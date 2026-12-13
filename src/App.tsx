import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type {
  Compra,
  CompraDespensaEntry,
  ItemLista,
  LimiaresAlerta,
  RealSegmentoId,
  SegmentoId,
  StatusToast,
  ViewMode,
} from './types/nfce';
import {
  calcularSugestoesLista,
  categorizarProduto,
  filtrarComprasPorSegmento,
  gerarCSV,
  parseBookmarkletJSON,
} from './utils/nfceLogic';
import {
  dbAddItemLista,
  dbClearCompras,
  dbClearListaConcluidos,
  dbDeleteCompra,
  dbDeleteItemLista,
  dbGetCategoriasManuais,
  dbGetCompras,
  dbGetLista,
  dbImportarCompras,
  dbPutCompra,
  dbRestoreFullBackup,
  dbSaveCategoriaManual,
  dbUpdateItemLista,
  prefs,
} from './utils/storage';
import { buildBackupPayload, parseBackupPayload, type SmartNFCBackupPayload } from './utils/backupPayload';
import {
  downloadDriveBackup,
  findDriveBackupFile,
  getAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
  saveDriveBackup,
  type DriveBackupFileMeta,
} from './utils/googleDrive';
import { criarDadosExemplo, LISTA_INICIAL_EXEMPLO } from './data/seedData';
import { DesktopView, type GoogleAccountSummary } from './components/DesktopView';
import { MobileAppView } from './components/MobileAppView';
import { ReceiptDetailModal } from './components/ReceiptDetailModal';
import { PasteNoteModal } from './components/PasteNoteModal';
import { LoginScreen } from './components/LoginScreen';
import { DriveConfirmModal, type DriveConfirmState } from './components/DriveConfirmModal';

export default function App() {
  const now = new Date();
  const [ready, setReady] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => prefs.getViewMode());
  const [darkMode, setDarkMode] = useState<boolean>(() => prefs.getDarkMode());
  const [segmentoAtivo, setSegmentoAtivo] = useState<SegmentoId>(() => prefs.getSegmento());
  const [mesResumo, setMesResumo] = useState<number>(now.getMonth());
  const [anoResumo, setAnoResumo] = useState<number>(now.getFullYear());

  const [todasCompras, setTodasCompras] = useState<Compra[]>([]);
  const [listaCompras, setListaCompras] = useState<ItemLista[]>([]);
  const [categoriasManuais, setCategoriasManuais] = useState<Record<string, string>>({});
  const [comprasDespensa, setComprasDespensa] = useState<Record<number, CompraDespensaEntry>>(() =>
    prefs.getComprasDespensa()
  );
  const [listaSuperfluos, setListaSuperfluos] = useState<string[]>(() => prefs.getSuperfluos());
  const [datasPrevistas, setDatasPrevistas] = useState<Record<string, string>>(() =>
    prefs.getDatasPrevistas()
  );
  const [limiares, setLimiares] = useState<LimiaresAlerta>(() => prefs.getLimiares());

  const [selectedCompraId, setSelectedCompraId] = useState<number | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pastedDraft, setPastedDraft] = useState('');
  const [toast, setToast] = useState<StatusToast | null>(null);

  // Google Auth & Google Drive Backup state
  const [sessionUnlocked, setSessionUnlocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).get('autostart') === '1') {
        return true;
      }
      return prefs.getSessionUnlocked();
    }
    return false;
  });
  const [googleUser, setGoogleUser] = useState<GoogleAccountSummary | null>(null);
  const [driveBackupMeta, setDriveBackupMeta] = useState<DriveBackupFileMeta | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authSyncStatus, setAuthSyncStatus] = useState('');
  const [authError, setAuthError] = useState('');
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveConfirm, setDriveConfirm] = useState<DriveConfirmState | null>(null);

  const notify = useCallback(
    (message: string, type: StatusToast['type'] = 'info') => {
      setToast({ message, type });
    },
    []
  );

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    prefs.setDarkMode(darkMode);
  }, [darkMode]);

  // Reload all IndexedDB stores
  const refreshData = useCallback(async () => {
    const [compras, lista, cats] = await Promise.all([
      dbGetCompras(),
      dbGetLista(),
      dbGetCategoriasManuais(),
    ]);
    setTodasCompras(compras);
    setListaCompras(lista);
    setCategoriasManuais(cats);
  }, []);

  // Initial load + seed realistic demo data on first visit
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const existentes = await dbGetCompras();
        if (existentes.length === 0 && !prefs.isSeeded()) {
          const demoCompras = criarDadosExemplo();
          for (const c of demoCompras) {
            await dbPutCompra(c);
          }
          for (const item of LISTA_INICIAL_EXEMPLO) {
            await dbAddItemLista(item.nome, item.concluido);
          }
          // Mark the latest two market receipts in Despensa so the Pantry view is immediately populated
          const initDespensa: Record<number, CompraDespensaEntry> = {
            [demoCompras[0].id]: { incluir: true, itensExcluidos: [] },
            [demoCompras[4].id]: { incluir: true, itensExcluidos: [] },
          };
          prefs.setComprasDespensa(initDespensa);
          if (active) setComprasDespensa(initDespensa);
          prefs.markSeeded();
        }
        if (active) {
          await refreshData();
          setReady(true);
        }
      } catch (err) {
        console.error('Erro ao inicializar SmartNFC:', err);
        if (active) {
          setReady(true);
          notify('Não foi possível abrir o banco local.', 'error');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshData, notify]);

  // Listen to Firebase Auth state (persisted login session, strictly in-memory Drive token)
  useEffect(() => {
    const unsub = initAuth(
      (user) => {
        setGoogleUser({
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        });
        prefs.setSessionUnlocked(true);
        setSessionUnlocked(true);
      },
      () => {
        setGoogleUser(null);
        setDriveBackupMeta(null);
      }
    );
    return () => unsub();
  }, []);

  const applyRestoredBackup = useCallback(
    async (backup: SmartNFCBackupPayload) => {
      await dbRestoreFullBackup({
        compras: backup.compras,
        listaCompras: backup.listaCompras,
        categoriasManuais: backup.categoriasManuais,
      });
      if (backup.comprasDespensa) {
        prefs.setComprasDespensa(backup.comprasDespensa);
        setComprasDespensa(backup.comprasDespensa);
      }
      if (backup.listaSuperfluos) {
        prefs.setSuperfluos(backup.listaSuperfluos);
        setListaSuperfluos(backup.listaSuperfluos);
      }
      if (backup.datasPrevistas) {
        prefs.setDatasPrevistas(backup.datasPrevistas);
        setDatasPrevistas(backup.datasPrevistas);
      }
      if (backup.limiares) {
        prefs.setLimiares(backup.limiares);
        setLimiares(backup.limiares);
      }
      prefs.markSeeded();
      await refreshData();
    },
    [refreshData]
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthError('');
    setAuthLoading(true);
    setAuthSyncStatus('Entrando com sua conta Google...');
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser({
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
      });

      // Automatically look up and pull backup from Google Drive on login
      setAuthSyncStatus('Verificando backup no Google Drive...');
      const file = await findDriveBackupFile(accessToken);
      setDriveBackupMeta(file);

      if (file) {
        setAuthSyncStatus('Puxando backup do Google Drive...');
        const backup = await downloadDriveBackup(accessToken, file.id);
        await applyRestoredBackup(backup);
        prefs.setSessionUnlocked(true);
        setSessionUnlocked(true);
        notify(
          `Backup restaurado do Google Drive (${backup.compras.length} notas).`,
          'success'
        );
      } else {
        prefs.setSessionUnlocked(true);
        setSessionUnlocked(true);
        notify(
          `Conectado como ${user.displayName || user.email}. Nenhum backup anterior no Drive — salve quando quiser.`,
          'info'
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login com o Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login cancelado. Tente novamente quando quiser.');
      } else {
        setAuthError(msg);
        notify(msg, 'error');
      }
    } finally {
      setAuthLoading(false);
      setAuthSyncStatus('');
    }
  }, [applyRestoredBackup, notify]);

  const handleLogoutGoogle = useCallback(async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setDriveBackupMeta(null);
    prefs.setSessionUnlocked(false);
    setSessionUnlocked(false);
    notify('Você saiu da sua conta Google.', 'info');
  }, [notify]);

  const ensureDriveToken = useCallback(async (): Promise<string | null> => {
    const existing = getAccessToken();
    if (existing) return existing;
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser({
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
      });
      prefs.setSessionUnlocked(true);
      setSessionUnlocked(true);
      return accessToken;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível autorizar acesso ao Google Drive.';
      if (!msg.includes('popup-closed-by-user')) {
        notify(msg, 'error');
      }
      return null;
    }
  }, [notify]);

  const handleRequestSaveDrive = useCallback(async () => {
    setDriveBusy(true);
    try {
      const token = await ensureDriveToken();
      if (!token) return;
      const existing = await findDriveBackupFile(token);
      setDriveBackupMeta(existing);
      setDriveConfirm({
        mode: 'save',
        hasExistingFile: Boolean(existing),
        notasCount: todasCompras.length,
        listaCount: listaCompras.length,
        lastModifiedLabel: existing?.modifiedTime
          ? new Date(existing.modifiedTime).toLocaleString('pt-BR')
          : undefined,
      });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao consultar o Google Drive.',
        'error'
      );
    } finally {
      setDriveBusy(false);
    }
  }, [ensureDriveToken, todasCompras.length, listaCompras.length, notify]);

  const handleRequestRestoreDrive = useCallback(async () => {
    setDriveBusy(true);
    try {
      const token = await ensureDriveToken();
      if (!token) return;
      const existing = await findDriveBackupFile(token);
      setDriveBackupMeta(existing);
      if (!existing) {
        notify('Nenhum arquivo de backup encontrado no seu Google Drive ainda.', 'info');
        return;
      }
      setDriveConfirm({
        mode: 'restore',
        hasExistingFile: true,
        notasCount: todasCompras.length,
        listaCount: listaCompras.length,
        lastModifiedLabel: existing.modifiedTime
          ? new Date(existing.modifiedTime).toLocaleString('pt-BR')
          : undefined,
      });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao consultar o Google Drive.',
        'error'
      );
    } finally {
      setDriveBusy(false);
    }
  }, [ensureDriveToken, todasCompras.length, listaCompras.length, notify]);

  const handleConfirmDriveAction = useCallback(async () => {
    if (!driveConfirm) return;
    const token = getAccessToken();
    if (!token) {
      setDriveConfirm(null);
      notify('Sessão expirada. Entre com o Google novamente.', 'error');
      return;
    }
    setDriveBusy(true);
    try {
      if (driveConfirm.mode === 'save') {
        const payload = buildBackupPayload({
          compras: todasCompras,
          listaCompras,
          categoriasManuais,
          comprasDespensa,
          listaSuperfluos,
          datasPrevistas,
          limiares,
        });
        const savedMeta = await saveDriveBackup(token, payload, driveBackupMeta?.id);
        setDriveBackupMeta(savedMeta);
        setDriveConfirm(null);
        notify('Backup salvo com segurança no Google Drive!', 'success');
      } else {
        const fileId = driveBackupMeta?.id;
        if (!fileId) {
          throw new Error('Arquivo de backup não encontrado no Google Drive.');
        }
        const backup = await downloadDriveBackup(token, fileId);
        await applyRestoredBackup(backup);
        setDriveConfirm(null);
        notify(
          `Backup restaurado do Google Drive (${backup.compras.length} notas).`,
          'success'
        );
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Erro ao sincronizar com o Google Drive.',
        'error'
      );
    } finally {
      setDriveBusy(false);
    }
  }, [
    driveConfirm,
    todasCompras,
    listaCompras,
    categoriasManuais,
    comprasDespensa,
    listaSuperfluos,
    datasPrevistas,
    limiares,
    driveBackupMeta,
    applyRestoredBackup,
    notify,
  ]);

  // Global Ctrl+V paste handler for Bookmarklet JSON
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || '';
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;
      const text = e.clipboardData?.getData('text')?.trim() || '';
      if (!text || (!text.startsWith('{') && !text.includes('"itens"'))) return;
      e.preventDefault();
      setPastedDraft(text);
      setPasteModalOpen(true);
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  const comprasFiltradasSegmento = useMemo(
    () => filtrarComprasPorSegmento(todasCompras, segmentoAtivo),
    [todasCompras, segmentoAtivo]
  );

  const selectedCompra = useMemo(
    () => todasCompras.find((c) => c.id === selectedCompraId) || null,
    [todasCompras, selectedCompraId]
  );

  const handleSwitchViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    prefs.setViewMode(mode);
    notify(
      mode === 'mobile'
        ? 'Modo Mobile ativado — layout simplificado estilo app.'
        : 'Modo Desktop completo ativado.',
      'info'
    );
  };

  const handleChangeSegmento = (seg: SegmentoId) => {
    setSegmentoAtivo(seg);
    prefs.setSegmento(seg);
  };

  const handleChangeMes = (delta: number) => {
    const d = new Date(anoResumo, mesResumo + delta, 1);
    setMesResumo(d.getMonth());
    setAnoResumo(d.getFullYear());
  };

  const handleImportBookmarklet = async (jsonText: string, segmento: RealSegmentoId) => {
    const compra = parseBookmarkletJSON(jsonText, segmento, categoriasManuais);
    if (compra.chave && todasCompras.some((c) => c.chave === compra.chave)) {
      throw new Error('Esta nota fiscal já está registrada.');
    }
    await dbPutCompra(compra);
    await refreshData();
    setPastedDraft('');
    notify(`Nota registrada: ${compra.mercado}`, 'success');
  };

  const handleAddItemLista = async (nome: string) => {
    const trimmed = nome.trim();
    if (!trimmed) return;
    const exists = listaCompras.some(
      (i) => !i.concluido && i.nome.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      notify(`"${trimmed}" já está na lista.`, 'info');
      return;
    }
    await dbAddItemLista(trimmed, false);
    await refreshData();
    notify(`"${trimmed}" adicionado à lista.`, 'success');
  };

  const handleToggleItemLista = async (item: ItemLista) => {
    await dbUpdateItemLista({ ...item, concluido: !item.concluido });
    await refreshData();
  };

  const handleDeleteItemLista = async (id: number) => {
    await dbDeleteItemLista(id);
    await refreshData();
  };

  const handleClearListaConcluidos = async () => {
    await dbClearListaConcluidos();
    await refreshData();
    notify('Itens concluídos removidos.', 'success');
  };

  const handleGerarListaAuto = async () => {
    const ativos = new Set(listaCompras.filter((i) => !i.concluido).map((i) => i.nome.trim()));
    const sugestoes = calcularSugestoesLista(comprasFiltradasSegmento, ativos, limiares);
    if (sugestoes.length === 0) {
      notify('Nenhum produto recorrente precisa de reposição agora.', 'info');
      return;
    }
    let added = 0;
    for (const s of sugestoes.slice(0, 6)) {
      if (!ativos.has(s.nome)) {
        await dbAddItemLista(s.nome, false);
        added++;
      }
    }
    await refreshData();
    notify(`${added} item(ns) sugerido(s) adicionado(s) à lista.`, 'success');
  };

  const handleToggleCompraDespensa = (purchaseId: number) => {
    setComprasDespensa((prev) => {
      const next = { ...prev };
      if (next[purchaseId]?.incluir) {
        delete next[purchaseId];
      } else {
        next[purchaseId] = { incluir: true, itensExcluidos: [] };
      }
      prefs.setComprasDespensa(next);
      return next;
    });
  };

  const handleToggleItemDespensa = (purchaseId: number, idx: number) => {
    setComprasDespensa((prev) => {
      const current = prev[purchaseId];
      if (!current?.incluir) return prev;
      const excl = [...(current.itensExcluidos || [])];
      const pos = excl.indexOf(idx);
      if (pos >= 0) excl.splice(pos, 1);
      else excl.push(idx);
      const next = { ...prev, [purchaseId]: { ...current, itensExcluidos: excl } };
      prefs.setComprasDespensa(next);
      return next;
    });
  };

  const handleSetAllItensDespensa = (purchaseId: number, includeAll: boolean) => {
    const compra = todasCompras.find((c) => c.id === purchaseId);
    if (!compra) return;
    setComprasDespensa((prev) => {
      if (!prev[purchaseId]?.incluir) return prev;
      const next = {
        ...prev,
        [purchaseId]: {
          incluir: true,
          itensExcluidos: includeAll ? [] : compra.itens.map((_, i) => i),
        },
      };
      prefs.setComprasDespensa(next);
      return next;
    });
  };

  const handleSaveCategoriaManual = async (produtoNome: string, categoria: string) => {
    await dbSaveCategoriaManual(produtoNome, categoria);
    const updatedMap = { ...categoriasManuais, [produtoNome.toLowerCase().trim()]: categoria };
    for (const compra of todasCompras) {
      let changed = false;
      const novosItens = compra.itens.map((it) => {
        if (it.nome.trim() === produtoNome.trim()) {
          changed = true;
          return { ...it, categoria };
        }
        return it;
      });
      if (changed) {
        await dbPutCompra({ ...compra, itens: novosItens });
      }
    }
    setCategoriasManuais(updatedMap);
    await refreshData();
    notify(`Categoria atualizada para "${categoria}".`, 'success');
  };

  const handleDeleteCompra = async (id: number) => {
    await dbDeleteCompra(id);
    setComprasDespensa((prev) => {
      const next = { ...prev };
      delete next[id];
      prefs.setComprasDespensa(next);
      return next;
    });
    await refreshData();
    notify('Nota fiscal excluída.', 'info');
  };

  const handleDespensaIgnorar = (nome: string) => {
    setListaSuperfluos((prev) => {
      if (prev.includes(nome)) return prev;
      const next = [...prev, nome];
      prefs.setSuperfluos(next);
      return next;
    });
    notify(`"${nome}" ocultado da despensa.`, 'info');
  };

  const handleUpdateDataPrevista = (nome: string, data: string) => {
    setDatasPrevistas((prev) => {
      const next = { ...prev };
      if (data) next[nome] = data;
      else delete next[nome];
      prefs.setDatasPrevistas(next);
      return next;
    });
  };

  const handleUpdateLimiares = (novo: LimiaresAlerta) => {
    if (novo.emFalta < novo.quaseAcabando || novo.quaseAcabando < novo.proximo) {
      notify('Ordem inválida: Em falta ≥ Quase acabando ≥ Em breve.', 'error');
      return;
    }
    setLimiares(novo);
    prefs.setLimiares(novo);
    notify('Limiares salvos com sucesso.', 'success');
  };

  const handleExportCSV = () => {
    if (todasCompras.length === 0) {
      notify('Nenhuma nota para exportar.', 'warning');
      return;
    }
    const csv = gerarCSV(todasCompras);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `smartnfc_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    notify(`${todasCompras.length} notas exportadas em CSV.`, 'success');
  };

  const handleExportJSON = () => {
    if (todasCompras.length === 0) {
      notify('Nenhuma nota para exportar.', 'warning');
      return;
    }
    const payload = buildBackupPayload({
      compras: todasCompras,
      listaCompras,
      categoriasManuais,
      comprasDespensa,
      listaSuperfluos,
      datasPrevistas,
      limiares,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `smartnfc_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    notify(`${todasCompras.length} notas exportadas em JSON.`, 'success');
  };

  const handleImportJSONFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(JSON.parse(text));
      const n = await dbImportarCompras(parsed.compras, categoriasManuais);
      await refreshData();
      notify(`${n} nota(s) importada(s) com sucesso!`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao importar JSON.', 'error');
    }
  };

  const handleRecategorizar = async () => {
    let atualizadas = 0;
    for (const c of todasCompras) {
      let changed = false;
      const novosItens = c.itens.map((i) => {
        if (!i.categoria || i.categoria === 'Outros') {
          const cat = categorizarProduto(i.nome, categoriasManuais);
          if (cat !== 'Outros') {
            changed = true;
            return { ...i, categoria: cat };
          }
        }
        return i;
      });
      if (changed) {
        await dbPutCompra({ ...c, itens: novosItens });
        atualizadas++;
      }
    }
    await refreshData();
    notify(`${atualizadas} compra(s) recategorizada(s).`, 'success');
  };

  const handleLimparTudo = async () => {
    await dbClearCompras();
    setComprasDespensa({});
    prefs.setComprasDespensa({});
    await refreshData();
    notify('Todas as compras foram apagadas.', 'info');
  };

  const handleRestaurarExemplos = async () => {
    const demo = criarDadosExemplo();
    const added = await dbImportarCompras(demo, categoriasManuais);
    const nextDesp = {
      ...comprasDespensa,
      [demo[0].id]: { incluir: true, itensExcluidos: [] },
      [demo[4].id]: { incluir: true, itensExcluidos: [] },
    };
    setComprasDespensa(nextDesp);
    prefs.setComprasDespensa(nextDesp);
    await refreshData();
    notify(
      added > 0
        ? `${added} notas de exemplo restauradas.`
        : 'As notas de exemplo já estão presentes.',
      'success'
    );
  };

  if (!ready) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#f8f7fc] text-sm text-slate-500 dark:bg-[#0d0b14] dark:text-slate-400">
        Carregando SmartNFC...
      </div>
    );
  }

  if (!sessionUnlocked) {
    return (
      <LoginScreen
        darkMode={darkMode}
        isLoading={authLoading}
        syncStatus={authSyncStatus}
        errorMessage={authError}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onSignInGoogle={handleSignInGoogle}
        onContinueLocal={() => {
          prefs.setSessionUnlocked(true);
          setSessionUnlocked(true);
          notify('Modo local ativado. Conecte o Google Drive em Backup quando quiser.', 'info');
        }}
      />
    );
  }

  const sharedProps = {
    todasCompras,
    comprasFiltradasSegmento,
    listaCompras,
    segmentoAtivo,
    mesResumo,
    anoResumo,
    darkMode,
    comprasDespensa,
    listaSuperfluos,
    datasPrevistas,
    limiares,
    categoriasManuais,
    onChangeSegmento: handleChangeSegmento,
    onChangeMes: handleChangeMes,
    onToggleDarkMode: () => setDarkMode((d) => !d),
    onSwitchViewMode: handleSwitchViewMode,
    onSelectCompra: (c: Compra) => setSelectedCompraId(c.id),
    onOpenPasteModal: () => {
      setPastedDraft('');
      setPasteModalOpen(true);
    },
    onAddItemLista: handleAddItemLista,
    onToggleItemLista: handleToggleItemLista,
    onDeleteItemLista: handleDeleteItemLista,
    onClearListaConcluidos: handleClearListaConcluidos,
    onGerarListaAuto: handleGerarListaAuto,
    onToggleCompraDespensa: handleToggleCompraDespensa,
    onDespensaAddLista: handleAddItemLista,
    onDespensaIgnorar: handleDespensaIgnorar,
    onUpdateDataPrevista: handleUpdateDataPrevista,
    onUpdateLimiares: handleUpdateLimiares,
    onExportCSV: handleExportCSV,
    onExportJSON: handleExportJSON,
    onImportJSONFile: handleImportJSONFile,
    onRecategorizar: handleRecategorizar,
    onLimparTudo: handleLimparTudo,
    onRestaurarExemplos: handleRestaurarExemplos,
    onNotify: notify,
    googleUser,
    driveBackupMeta,
    driveBusy,
    onSignInGoogle: handleSignInGoogle,
    onLogoutGoogle: handleLogoutGoogle,
    onRequestSaveDrive: handleRequestSaveDrive,
    onRequestRestoreDrive: handleRequestRestoreDrive,
  };

  return (
    <>
      {viewMode === 'mobile' ? (
        <MobileAppView {...sharedProps} />
      ) : (
        <DesktopView {...sharedProps} />
      )}

      <ReceiptDetailModal
        compra={selectedCompra}
        isMobile={viewMode === 'mobile'}
        despensaEntry={selectedCompra ? comprasDespensa[selectedCompra.id] : undefined}
        categoriasManuais={categoriasManuais}
        onClose={() => setSelectedCompraId(null)}
        onToggleCompraDespensa={handleToggleCompraDespensa}
        onToggleItemDespensa={handleToggleItemDespensa}
        onSetAllItensDespensa={handleSetAllItensDespensa}
        onSaveCategoriaManual={handleSaveCategoriaManual}
        onDeleteCompra={handleDeleteCompra}
      />

      <PasteNoteModal
        isOpen={pasteModalOpen}
        isMobile={viewMode === 'mobile'}
        initialText={pastedDraft}
        onClose={() => {
          setPasteModalOpen(false);
          setPastedDraft('');
        }}
        onImportBookmarklet={handleImportBookmarklet}
        onCopySuccess={(m) => notify(m, 'success')}
      />

      <DriveConfirmModal
        state={driveConfirm}
        isMobile={viewMode === 'mobile'}
        busy={driveBusy}
        onConfirm={handleConfirmDriveAction}
        onCancel={() => setDriveConfirm(null)}
      />

      {/* Non-intrusive Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg transition-all ${
            viewMode === 'mobile'
              ? 'bottom-20 left-1/2 w-[calc(100%-2rem)] max-w-[390px] -translate-x-1/2'
              : 'right-5 bottom-5'
          } ${
            toast.type === 'success'
              ? 'border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-100'
              : toast.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
                : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dispensar aviso"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
