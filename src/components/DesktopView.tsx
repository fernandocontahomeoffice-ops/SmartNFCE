import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Home,
  Landmark,
  LogOut,
  Moon,
  PackageOpen,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Compra,
  CompraDespensaEntry,
  DesktopTabId,
  FiltroCompras,
  ItemLista,
  LimiaresAlerta,
  SegmentoId,
} from '../types/nfce';
import {
  ABAS_POR_SEGMENTO,
  CORES_CATEGORIA,
  SEGMENTOS,
  SEGMENTOS_CHIPS,
  buscarHistoricoProduto,
  calcularAlertasPreco,
  calcularAliquotaEfetivaMensal,
  calcularCategoriasMes,
  calcularEvolucaoMensal,
  calcularItensDespensa,
  calcularResumoMes,
  calcularSugestoesLista,
  calcularTributosPorEsfera,
  categorizarProduto,
  extrairMesAno,
  filtrarCompras,
  formatCurrency,
  getTributoCompra,
  normalizarNome,
  parseBRNumber,
  parseDataBR,
} from '../utils/nfceLogic';
import { SEFAZ_BOOKMARKLET } from '../data/seedData';
import type { DriveBackupFileMeta } from '../utils/googleDrive';
import { DonutChart, HorizontalBarList, MonthlyBarChart, SimpleLineChart } from './Charts';

export interface GoogleAccountSummary {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface SmartNFCViewProps {
  todasCompras: Compra[];
  comprasFiltradasSegmento: Compra[];
  listaCompras: ItemLista[];
  segmentoAtivo: SegmentoId;
  mesResumo: number;
  anoResumo: number;
  darkMode: boolean;
  comprasDespensa: Record<number, CompraDespensaEntry>;
  listaSuperfluos: string[];
  datasPrevistas: Record<string, string>;
  limiares: LimiaresAlerta;
  categoriasManuais: Record<string, string>;
  onChangeSegmento: (seg: SegmentoId) => void;
  onChangeMes: (delta: number) => void;
  onToggleDarkMode: () => void;
  onSwitchViewMode: (mode: 'desktop' | 'mobile') => void;
  onSelectCompra: (compra: Compra) => void;
  onOpenPasteModal: () => void;
  onAddItemLista: (nome: string) => void;
  onToggleItemLista: (item: ItemLista) => void;
  onDeleteItemLista: (id: number) => void;
  onClearListaConcluidos: () => void;
  onGerarListaAuto: () => void;
  onToggleCompraDespensa: (id: number) => void;
  onDespensaAddLista: (nome: string) => void;
  onDespensaIgnorar: (nome: string) => void;
  onUpdateDataPrevista: (nome: string, data: string) => void;
  onUpdateLimiares: (l: LimiaresAlerta) => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSONFile: (file: File) => void;
  onRecategorizar: () => void;
  onLimparTudo: () => void;
  onRestaurarExemplos: () => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error' | 'warning') => void;
  googleUser: GoogleAccountSummary | null;
  driveBackupMeta: DriveBackupFileMeta | null;
  driveBusy: boolean;
  onSignInGoogle: () => void;
  onLogoutGoogle: () => void;
  onRequestSaveDrive: () => void;
  onRequestRestoreDrive: () => void;
}

const TAB_DEFS: Array<{ id: DesktopTabId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'compras', label: 'Compras', icon: Receipt },
  { id: 'lista', label: 'Lista', icon: ShoppingCart },
  { id: 'despensa', label: 'Despensa', icon: PackageOpen },
  { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
  { id: 'tributos', label: 'Tributos', icon: Landmark },
  { id: 'admin', label: 'Admin', icon: Settings },
];

export function DesktopView(props: SmartNFCViewProps) {
  const {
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
    onChangeSegmento,
    onChangeMes,
    onToggleDarkMode,
    onSwitchViewMode,
    onSelectCompra,
    onOpenPasteModal,
    onAddItemLista,
    onToggleItemLista,
    onDeleteItemLista,
    onClearListaConcluidos,
    onGerarListaAuto,
    onToggleCompraDespensa,
    onDespensaAddLista,
    onDespensaIgnorar,
    onUpdateDataPrevista,
    onUpdateLimiares,
    onExportCSV,
    onExportJSON,
    onImportJSONFile,
    onRecategorizar,
    onLimparTudo,
    onRestaurarExemplos,
    onNotify,
    googleUser,
    driveBackupMeta,
    driveBusy,
    onSignInGoogle,
    onLogoutGoogle,
    onRequestSaveDrive,
    onRequestRestoreDrive,
  } = props;

  const [activeTab, setActiveTab] = useState<DesktopTabId>('home');
  const [periodoGrafico, setPeriodoGrafico] = useState<3 | 6 | 12>(6);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [filtroCompras, setFiltroCompras] = useState<FiltroCompras>({
    busca: '',
    periodo: 'todos',
    ordenacao: 'data-desc',
  });
  const [novoItemLista, setNovoItemLista] = useState('');
  const [filtroMesesDespensa, setFiltroMesesDespensa] = useState(3);
  const [produtoMercado, setProdutoMercado] = useState('');
  const [buscaProduto, setBuscaProduto] = useState('');
  const [tributoPeriodo, setTributoPeriodo] = useState<'mes' | 'ano' | 'todos'>('todos');
  const [limiarForm, setLimiarForm] = useState<LimiaresAlerta>(limiares);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allowedTabs = ABAS_POR_SEGMENTO[segmentoAtivo] || ABAS_POR_SEGMENTO.todos;
  const currentTab: DesktopTabId = allowedTabs.includes(activeTab) ? activeTab : 'home';

  const resumoMes = useMemo(
    () => calcularResumoMes(comprasFiltradasSegmento, mesResumo, anoResumo),
    [comprasFiltradasSegmento, mesResumo, anoResumo]
  );

  const categoriasMes = useMemo(
    () =>
      calcularCategoriasMes(
        comprasFiltradasSegmento,
        mesResumo,
        anoResumo,
        segmentoAtivo,
        categoriasManuais
      ),
    [comprasFiltradasSegmento, mesResumo, anoResumo, segmentoAtivo, categoriasManuais]
  );

  const evolucao = useMemo(
    () => calcularEvolucaoMensal(comprasFiltradasSegmento, mesResumo, anoResumo, periodoGrafico),
    [comprasFiltradasSegmento, mesResumo, anoResumo, periodoGrafico]
  );

  const evolucao12 = useMemo(
    () => calcularEvolucaoMensal(comprasFiltradasSegmento, mesResumo, anoResumo, 12),
    [comprasFiltradasSegmento, mesResumo, anoResumo]
  );

  const comprasVisiveis = useMemo(
    () => filtrarCompras(comprasFiltradasSegmento, filtroCompras),
    [comprasFiltradasSegmento, filtroCompras]
  );

  const categoryDrilldownItems = useMemo(() => {
    if (!selectedCategory) return [];
    const list: Array<{
      data: string;
      mercado: string;
      nome: string;
      qtd: string;
      valor: string;
      total: number;
    }> = [];
    resumoMes.comprasDoMes.forEach((c) => {
      c.itens.forEach((i) => {
        const cat = i.categoria || categorizarProduto(i.nome, categoriasManuais);
        if (cat !== selectedCategory) return;
        const q = parseBRNumber(i.quantidade);
        const v = parseBRNumber(i.valor);
        list.push({
          data: c.dataHora || '',
          mercado: c.mercado,
          nome: i.nome,
          qtd: i.quantidade,
          valor: i.valor,
          total: q * v,
        });
      });
    });
    return list;
  }, [resumoMes.comprasDoMes, selectedCategory, categoriasManuais]);

  const nomesAtivosLista = useMemo(
    () => new Set(listaCompras.filter((i) => !i.concluido).map((i) => i.nome.trim())),
    [listaCompras]
  );

  const sugestoesLista = useMemo(
    () => calcularSugestoesLista(comprasFiltradasSegmento, nomesAtivosLista, limiares),
    [comprasFiltradasSegmento, nomesAtivosLista, limiares]
  );

  const itensDespensa = useMemo(
    () =>
      calcularItensDespensa(
        comprasFiltradasSegmento,
        comprasDespensa,
        listaSuperfluos,
        filtroMesesDespensa,
        categoriasManuais
      ),
    [
      comprasFiltradasSegmento,
      comprasDespensa,
      listaSuperfluos,
      filtroMesesDespensa,
      categoriasManuais,
    ]
  );

  const comprasNaDespensa = useMemo(
    () => comprasFiltradasSegmento.filter((c) => comprasDespensa[c.id]?.incluir),
    [comprasFiltradasSegmento, comprasDespensa]
  );

  const alertasPreco = useMemo(
    () => calcularAlertasPreco(comprasFiltradasSegmento),
    [comprasFiltradasSegmento]
  );

  const produtosUnicos = useMemo(() => {
    const map = new Map<string, number>();
    comprasFiltradasSegmento.forEach((c) => {
      c.itens.forEach((i) => {
        const n = normalizarNome(i.nome);
        map.set(n, (map.get(n) || 0) + 1);
      });
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [comprasFiltradasSegmento]);

  const precosPorMercado = useMemo(() => {
    const target = produtoMercado || produtosUnicos[0]?.[0] || '';
    if (!target) return [];
    const map: Record<string, number[]> = {};
    comprasFiltradasSegmento.forEach((c) => {
      c.itens.forEach((i) => {
        if (normalizarNome(i.nome) === target) {
          const v = parseBRNumber(i.valor);
          if (v > 0) {
            if (!map[c.mercado]) map[c.mercado] = [];
            map[c.mercado].push(v);
          }
        }
      });
    });
    return Object.entries(map)
      .map(([mercado, vals]) => ({
        key: mercado,
        label: mercado,
        value: vals.reduce((a, b) => a + b, 0) / vals.length,
        color: '#6d28d9',
      }))
      .sort((a, b) => a.value - b.value);
  }, [comprasFiltradasSegmento, produtoMercado, produtosUnicos]);

  const resultadosBuscaProduto = useMemo(
    () => buscarHistoricoProduto(comprasFiltradasSegmento, buscaProduto).ocorrencias,
    [comprasFiltradasSegmento, buscaProduto]
  );

  const tributosFiltrados = useMemo(() => {
    if (tributoPeriodo === 'mes') return resumoMes.comprasDoMes;
    if (tributoPeriodo === 'ano') {
      const lim = new Date(anoResumo, mesResumo - 11, 1);
      return comprasFiltradasSegmento.filter((c) => {
        const m = extrairMesAno(c.dataHora);
        return m ? new Date(m.ano, m.mes, 1) >= lim : false;
      });
    }
    return comprasFiltradasSegmento;
  }, [tributoPeriodo, resumoMes.comprasDoMes, comprasFiltradasSegmento, mesResumo, anoResumo]);

  const esferasTributos = useMemo(
    () => calcularTributosPorEsfera(tributosFiltrados),
    [tributosFiltrados]
  );

  const aliquotaMensal = useMemo(
    () => calcularAliquotaEfetivaMensal(comprasFiltradasSegmento, mesResumo, anoResumo, 6),
    [comprasFiltradasSegmento, mesResumo, anoResumo]
  );

  const handleAddListaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = novoItemLista.trim();
    if (!nome) return;
    onAddItemLista(nome);
    setNovoItemLista('');
  };

  const handleExportTXTLista = () => {
    const ativos = listaCompras.filter((i) => !i.concluido);
    if (ativos.length === 0) {
      onNotify('A lista de compras está vazia.', 'warning');
      return;
    }
    const text = `Lista de Compras SmartNFC\n${'='.repeat(30)}\n${ativos.map((i) => `- ${i.nome}`).join('\n')}`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lista_compras_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    onNotify('Lista exportada em TXT.', 'success');
  };

  const mesLabel = `${String(mesResumo + 1).padStart(2, '0')}/${anoResumo}`;

  return (
    <div className="min-h-[100dvh] bg-[#f8f7fc] text-slate-900 dark:bg-[#0d0b14] dark:text-slate-100">
      {/* Top Bar — 3 clean zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#141021]/90">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-6 px-6 py-3.5">
          {/* Zone 1: Single-line Wordmark */}
          <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <Receipt className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              SmartNFC
            </span>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {TAB_DEFS.filter((t) => allowedTabs.includes(t.id)).map((tab) => {
              const active = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-violet-50 font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenPasteModal}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-violet-700"
            >
              <ClipboardPaste className="h-4 w-4" />
              Importar Nota
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1160px] space-y-6 px-6 py-6">
        {/* Workspace Utility & KPI Toolbar */}
        <section
          aria-label="Resumo mensal e modo de exibição"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 dark:border-slate-800/80 dark:bg-[#161322]"
        >
          {/* Month switcher + clean unboxed KPIs */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => onChangeMes(-1)}
                aria-label="Mês anterior"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[72px] text-center font-mono-num text-sm font-semibold">
                {mesLabel}
              </span>
              <button
                type="button"
                onClick={() => onChangeMes(1)}
                aria-label="Mês seguinte"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center divide-x divide-slate-200 dark:divide-slate-800">
              <div className="pr-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Gastos no mês</div>
                <div className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                  {formatCurrency(resumoMes.total)}
                </div>
              </div>
              <div className="px-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Notas</div>
                <div className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                  {resumoMes.qtdNotas}
                </div>
              </div>
              <div className="pl-5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Ticket médio</div>
                <div className="font-mono-num text-xl font-bold text-teal-700 dark:text-teal-300">
                  {formatCurrency(resumoMes.media)}
                </div>
              </div>
            </div>
          </div>

          {/* Right workspace controls: Mobile Mode Switch + Dark Mode + SEFAZ */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchViewMode('mobile')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-violet-200 bg-violet-50 px-3.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-800/80 dark:bg-violet-950/50 dark:text-violet-200 dark:hover:bg-violet-950"
            >
              <Smartphone className="h-4 w-4" />
              Modo Mobile
            </button>

            <a
              href="https://www.sefaz.go.gov.br/nfce/consulta"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              SEFAZ
            </a>

            {googleUser ? (
              <button
                type="button"
                onClick={onRequestSaveDrive}
                disabled={driveBusy}
                title={`Conectado como ${googleUser.email || googleUser.displayName || 'Google'} — clique para salvar backup no Drive`}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 disabled:opacity-60 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Backup Drive
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={driveBusy}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <CloudUpload className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                Conectar Drive
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </section>

        {/* ==================== TAB: INÍCIO ==================== */}
        {currentTab === 'home' && (
          <div className="space-y-6">
            {/* Segment filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {SEGMENTOS_CHIPS.map((seg) => {
                  const active = segmentoAtivo === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => {
                        onChangeSegmento(seg.id);
                        setSelectedCategory(null);
                      }}
                      className={`min-h-[38px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all ${
                        active
                          ? 'text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-300 dark:hover:border-slate-700'
                      }`}
                      style={active ? { backgroundColor: seg.cor } : undefined}
                    >
                      {seg.nome}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Pressione Ctrl+V em qualquer tela para importar JSON da SEFAZ
              </span>
            </div>

            {/* 2-Column Dashboard Grid */}
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
              {/* Left: Spending Evolution */}
              <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Evolução de Gastos
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {segmentoAtivo === 'todos'
                        ? 'Composição mensal por segmento'
                        : `Total mensal em ${SEGMENTOS_CHIPS.find((s) => s.id === segmentoAtivo)?.nome}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                    {([3, 6, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPeriodoGrafico(m)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          periodoGrafico === m
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                        }`}
                      >
                        {m === 12 ? '1A' : `${m}M`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1">
                  <MonthlyBarChart
                    height={215}
                    data={evolucao.map((m) => ({
                      label: m.label,
                      value: m.total,
                      segments:
                        segmentoAtivo === 'todos'
                          ? SEGMENTOS.map((seg) => ({
                              key: seg.id,
                              label: seg.nome,
                              value: m.porSegmento[seg.id] || 0,
                              color: seg.cor,
                            })).filter((s) => s.value > 0)
                          : undefined,
                    }))}
                  />
                </div>
              </div>

              {/* Right: Categories / Segments of the Month */}
              <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {segmentoAtivo === 'todos' ? 'Gastos por Segmento' : 'Categorias do Mês'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {segmentoAtivo === 'todos'
                        ? 'Clique em um segmento para filtrar o painel'
                        : 'Clique em uma categoria para detalhar os itens'}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
                    {mesLabel}
                  </span>
                </div>

                <div className="flex-1">
                  <HorizontalBarList
                    items={categoriasMes.map((c) => ({
                      key: c.key,
                      label: c.label,
                      value: c.valor,
                      color: c.cor,
                    }))}
                    emptyText="Nenhum gasto registrado neste mês."
                    onSelect={(key) => {
                      if (segmentoAtivo === 'todos') {
                        onChangeSegmento(key as SegmentoId);
                      } else {
                        setSelectedCategory(key);
                      }
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Category Drilldown */}
            {selectedCategory && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold">
                      {selectedCategory} · {mesLabel}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {categoryDrilldownItems.length} item(ns) · Total{' '}
                      <strong className="font-mono-num text-teal-700 dark:text-teal-300">
                        {formatCurrency(
                          categoryDrilldownItems.reduce((a, b) => a + b.total, 0)
                        )}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" /> Fechar
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Data</th>
                        <th className="py-2 pr-3 font-medium">Mercado</th>
                        <th className="py-2 pr-3 font-medium">Produto</th>
                        <th className="py-2 pr-3 text-right font-medium">Qtd</th>
                        <th className="py-2 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {categoryDrilldownItems.map((it, idx) => (
                        <tr key={`${it.nome}-${idx}`}>
                          <td className="py-2.5 pr-3 font-mono-num text-slate-500">
                            {it.data.split(' ')[0]}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                            {it.mercado}
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                            {it.nome}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono-num">{it.qtd}</td>
                          <td className="py-2.5 text-right font-mono-num font-semibold">
                            {formatCurrency(it.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent Receipts Preview */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold">Compras Recentes</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('compras')}
                  className="text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300"
                >
                  Ver todas ({comprasFiltradasSegmento.length})
                </button>
              </div>
              {comprasFiltradasSegmento.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Nenhuma nota registrada neste segmento ainda.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPasteModal}
                    className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <ClipboardPaste className="h-4 w-4" /> Importar primeira nota
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {comprasFiltradasSegmento.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCompra(c)}
                      className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {c.mercado}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-num">{c.dataHora}</span>
                          <span aria-hidden="true">·</span>
                          <span>Nota {c.numero || '–'}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {c.itens.length} {c.itens.length === 1 ? 'item' : 'itens'}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                        {formatCurrency(parseBRNumber(c.total))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: COMPRAS ==================== */}
        {currentTab === 'compras' && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Histórico de Compras</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {comprasVisiveis.length} nota(s) encontrada(s) · Clique em qualquer nota para
                  inspecionar itens e impostos
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPasteModal}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Plus className="h-4 w-4" /> Nova Nota
              </button>
            </div>

            {/* Filters */}
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={filtroCompras.busca}
                  onChange={(e) => setFiltroCompras((f) => ({ ...f, busca: e.target.value }))}
                  placeholder="Buscar por mercado ou produto..."
                  aria-label="Buscar por mercado ou produto"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <select
                value={filtroCompras.periodo}
                onChange={(e) =>
                  setFiltroCompras((f) => ({
                    ...f,
                    periodo: e.target.value as FiltroCompras['periodo'],
                  }))
                }
                aria-label="Filtrar por período"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="todos">Todos os períodos</option>
                <option value="mes">Mês atual</option>
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="ano">Últimos 12 meses</option>
              </select>

              <select
                value={filtroCompras.ordenacao}
                onChange={(e) =>
                  setFiltroCompras((f) => ({
                    ...f,
                    ordenacao: e.target.value as FiltroCompras['ordenacao'],
                  }))
                }
                aria-label="Ordenar compras"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="data-desc">Data (mais recentes)</option>
                <option value="data-asc">Data (mais antigas)</option>
                <option value="valor-desc">Valor (maior primeiro)</option>
                <option value="valor-asc">Valor (menor primeiro)</option>
                <option value="mercado-asc">Mercado (A–Z)</option>
                <option value="mercado-desc">Mercado (Z–A)</option>
              </select>

              {(filtroCompras.busca ||
                filtroCompras.periodo !== 'todos' ||
                filtroCompras.ordenacao !== 'data-desc') && (
                <button
                  type="button"
                  onClick={() =>
                    setFiltroCompras({ busca: '', periodo: 'todos', ordenacao: 'data-desc' })
                  }
                  className="min-h-[40px] rounded-xl px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Limpar
                </button>
              )}
            </div>

            {/* List */}
            {comprasVisiveis.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhuma compra encontrada com os filtros atuais.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {comprasVisiveis.map((c) => {
                  const segMeta = SEGMENTOS.find((s) => s.id === c.segmento);
                  const naDesp = !!comprasDespensa[c.id]?.incluir;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCompra(c)}
                      className="flex w-full items-center justify-between gap-4 rounded-xl px-2 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {c.mercado}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-num">{c.dataHora || '–'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{segMeta?.nome || 'Mercado'}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {c.itens.length} {c.itens.length === 1 ? 'item' : 'itens'}
                          </span>
                          {naDesp && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-teal-700 dark:text-teal-300">
                                Na despensa
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                          {formatCurrency(parseBRNumber(c.total))}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-400">
                          {c.formaPagamento || 'NFC-e'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: LISTA ==================== */}
        {currentTab === 'lista' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Main Checklist */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-2 dark:border-slate-800/80 dark:bg-[#161322]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">Lista de Compras</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {listaCompras.filter((i) => !i.concluido).length} pendente(s) ·{' '}
                    {listaCompras.filter((i) => i.concluido).length} concluído(s)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onGerarListaAuto}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Gerar Automática
                  </button>
                  <button
                    type="button"
                    onClick={onClearListaConcluidos}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Limpar concluídos
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTXTLista}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Baixar TXT
                  </button>
                </div>
              </div>

              {/* Add item form */}
              <form onSubmit={handleAddListaSubmit} className="mb-4 flex gap-2">
                <input
                  type="text"
                  value={novoItemLista}
                  onChange={(e) => setNovoItemLista(e.target.value)}
                  placeholder="Adicionar item à lista (ex: Café Pilão 500g)..."
                  aria-label="Nome do novo item da lista"
                  className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  <Plus className="h-4 w-4" /> Adicionar
                </button>
              </form>

              {listaCompras.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Sua lista está vazia. Adicione um item acima ou gere sugestões automáticas.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {listaCompras.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <label className="flex flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={item.concluido}
                          onChange={() => onToggleItemLista(item)}
                          className="h-4 w-4 accent-violet-600"
                        />
                        <span
                          className={`text-sm ${
                            item.concluido
                              ? 'text-slate-400 line-through'
                              : 'font-medium text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.nome}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => onDeleteItemLista(item.id)}
                        aria-label={`Remover ${item.nome}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Smart Replenishment Suggestions */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <h3 className="text-base font-bold">Sugestões por Frequência</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Itens recorrentes próximos do intervalo médio de reposição
              </p>

              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {sugestoesLista.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhuma sugestão pendente no momento.
                  </p>
                ) : (
                  sugestoesLista.slice(0, 8).map((s) => (
                    <div key={s.nome} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {s.nome}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span
                            className={
                              s.status === 'em-falta'
                                ? 'font-semibold text-rose-600 dark:text-rose-400'
                                : s.status === 'quase-acabando'
                                  ? 'font-semibold text-amber-600 dark:text-amber-400'
                                  : 'text-violet-700 dark:text-violet-300'
                            }
                          >
                            {s.status === 'em-falta'
                              ? 'Provável falta'
                              : s.status === 'quase-acabando'
                                ? 'Quase acabando'
                                : 'Em breve'}
                          </span>
                          {' · '}há {Math.round(s.diasDesdeUltima)}d ({s.freq}x)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddItemLista(s.nome)}
                        aria-label={`Adicionar sugestão ${s.nome}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-violet-700 hover:bg-violet-50 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-violet-950/50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: DESPENSA ==================== */}
        {currentTab === 'despensa' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">Compras na Despensa</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {comprasNaDespensa.length} nota(s) ativa(s) no acompanhamento da despensa
                  </p>
                </div>
              </div>

              {comprasNaDespensa.length === 0 ? (
                <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                  Nenhuma compra marcada na despensa. Abra uma compra na aba Compras e clique em
                  &ldquo;Adicionar à despensa&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {comprasNaDespensa.map((c) => {
                    const excl = comprasDespensa[c.id]?.itensExcluidos?.length || 0;
                    const inc = c.itens.length - excl;
                    return (
                      <div key={c.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{c.mercado}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {c.dataHora} · {inc} de {c.itens.length} itens ativos
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCompra(c)}
                            className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Gerenciar itens
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleCompraDespensa(c.id)}
                            aria-label={`Remover ${c.mercado} da despensa`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">Itens Monitorados na Despensa</h2>
                <select
                  value={filtroMesesDespensa}
                  onChange={(e) => setFiltroMesesDespensa(Number(e.target.value))}
                  aria-label="Período da despensa"
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value={1}>Mês atual</option>
                  <option value={2}>Últimos 2 meses</option>
                  <option value={3}>Últimos 3 meses</option>
                  <option value={6}>Últimos 6 meses</option>
                </select>
              </div>

              {itensDespensa.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Nenhum item na despensa para o período escolhido.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Produto</th>
                        <th className="py-2 pr-3 font-medium">Categoria</th>
                        <th className="py-2 pr-3 text-right font-medium">Qtd</th>
                        <th className="py-2 pr-3 text-right font-medium">Freq.</th>
                        <th className="py-2 pr-3 font-medium">Próx. Compra</th>
                        <th className="py-2 text-right font-medium">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {itensDespensa.map((item) => (
                        <tr key={item.nome}>
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                            {item.nome}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400">
                            {item.categoria}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono-num">
                            {item.quantidadeComprada.toFixed(1).replace('.', ',')}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono-num">
                            {item.freqTotal}x
                          </td>
                          <td className="py-2.5 pr-3">
                            <input
                              type="date"
                              value={datasPrevistas[item.nome] ?? item.dataPrevistaAuto}
                              onChange={(e) => onUpdateDataPrevista(item.nome, e.target.value)}
                              aria-label={`Próxima compra prevista de ${item.nome}`}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onDespensaAddLista(item.nome)}
                                className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                              >
                                Em falta
                              </button>
                              <button
                                type="button"
                                onClick={() => onDespensaIgnorar(item.nome)}
                                className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Ignorar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: ESTATÍSTICAS ==================== */}
        {currentTab === 'estatisticas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <h2 className="mb-4 text-base font-bold">Gastos por Categoria ({mesLabel})</h2>
                <DonutChart
                  data={categoriasMes.map((c) => ({
                    label: c.label,
                    value: c.valor,
                    color: c.cor,
                  }))}
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <h2 className="mb-4 text-base font-bold">Evolução do Ticket Médio (12 meses)</h2>
                <SimpleLineChart
                  labels={evolucao12.map((e) => e.label)}
                  series={[
                    {
                      label: 'Ticket Médio',
                      color: '#6d28d9',
                      points: evolucao12.map((e) => (e.qtdNotas > 0 ? e.ticketMedio : null)),
                    },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Top 10 Products */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <h2 className="mb-4 text-base font-bold">Top Produtos Mais Comprados</h2>
                <HorizontalBarList
                  items={produtosUnicos.slice(0, 8).map(([nome, freq]) => ({
                    key: nome,
                    label: nome,
                    value: freq,
                    color: '#6d28d9',
                  }))}
                  formatValue={(v) => `${v}x`}
                />
              </div>

              {/* Price per Market */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold">Preço Médio por Mercado</h2>
                  <select
                    value={produtoMercado || produtosUnicos[0]?.[0] || ''}
                    onChange={(e) => setProdutoMercado(e.target.value)}
                    aria-label="Selecionar produto para comparar mercados"
                    className="min-h-[36px] max-w-[220px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {produtosUnicos.map(([nome]) => (
                      <option key={nome} value={nome}>
                        {nome}
                      </option>
                    ))}
                  </select>
                </div>
                <HorizontalBarList
                  items={precosPorMercado}
                  emptyText="Selecione um produto para comparar preços."
                />
              </div>
            </div>

            {/* Price Alerts + Product Lookup */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <h2 className="text-base font-bold">Alertas de Alta de Preço</h2>
                </div>
                {alertasPreco.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhuma alta abrupta detectada nos produtos recorrentes.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="py-2 font-medium">Produto</th>
                        <th className="py-2 text-right font-medium">Média</th>
                        <th className="py-2 text-right font-medium">Último</th>
                        <th className="py-2 text-right font-medium">Alta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {alertasPreco.slice(0, 8).map((a) => (
                        <tr key={a.nome}>
                          <td className="py-2 font-medium">{a.nome}</td>
                          <td className="py-2 text-right font-mono-num text-slate-500">
                            {formatCurrency(a.media)}
                          </td>
                          <td className="py-2 text-right font-mono-num font-semibold">
                            {formatCurrency(a.ultimo)}
                          </td>
                          <td className="py-2 text-right font-mono-num font-semibold text-rose-600 dark:text-rose-400">
                            +{a.variacao.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <h2 className="mb-3 text-base font-bold">Buscar Histórico de Produto</h2>
                <input
                  type="search"
                  value={buscaProduto}
                  onChange={(e) => setBuscaProduto(e.target.value)}
                  placeholder="Digite o nome do produto (ex: Café, Leite, Arroz)..."
                  aria-label="Buscar histórico de produto"
                  className="mb-3 min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
                {!buscaProduto.trim() ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Digite um termo para ver ocorrências e preço médio.
                  </p>
                ) : resultadosBuscaProduto.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhum item encontrado para &ldquo;{buscaProduto}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>{resultadosBuscaProduto.length}</strong> ocorrência(s) · Preço médio{' '}
                      <strong className="font-mono-num text-teal-700 dark:text-teal-300">
                        {formatCurrency(
                          resultadosBuscaProduto.reduce((a, b) => a + b.valor, 0) /
                            resultadosBuscaProduto.length
                        )}
                      </strong>
                    </p>
                    <div className="max-h-52 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {resultadosBuscaProduto.map((r, i) => (
                            <tr key={`${r.nome}-${i}`}>
                              <td className="py-1.5 font-mono-num text-slate-500">{r.data}</td>
                              <td className="py-1.5 font-medium">{r.nome}</td>
                              <td className="py-1.5 text-right font-mono-num font-semibold">
                                {formatCurrency(r.valor)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: TRIBUTOS ==================== */}
        {currentTab === 'tributos' && (
          <div className="space-y-6">
            {/* 4 KPI Summary */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {(() => {
                const totalAno = evolucao12.reduce((a, b) => a + b.total, 0);
                const tribAno = evolucao12.reduce((a, b) => a + b.tributos, 0);
                const notasComTrib = resumoMes.comprasDoMes.filter(
                  (c) => getTributoCompra(c) > 0
                ).length;
                return [
                  {
                    label: `Tributos (${mesLabel})`,
                    value: formatCurrency(resumoMes.totalTributos),
                    sub: `${resumoMes.total > 0 ? ((resumoMes.totalTributos / resumoMes.total) * 100).toFixed(1) : '0.0'}% do gasto`,
                  },
                  {
                    label: 'Pago em 12 meses',
                    value: formatCurrency(tribAno),
                    sub: `${totalAno > 0 ? ((tribAno / totalAno) * 100).toFixed(1) : '0.0'}% do total`,
                  },
                  {
                    label: 'Média por nota',
                    value: formatCurrency(
                      notasComTrib > 0 ? resumoMes.totalTributos / notasComTrib : 0
                    ),
                    sub: `${notasComTrib} nota(s) no mês`,
                  },
                  {
                    label: 'Notas detalhadas',
                    value: String(esferasTributos.notasDetalhadas),
                    sub: 'Com ICMS / PIS / COFINS',
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-[#161322]"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
                    <div className="mt-1 font-mono-num text-xl font-bold text-rose-600 dark:text-rose-400">
                      {k.value}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{k.sub}</div>
                  </div>
                ));
              })()}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold">Tributos por Esfera</h2>
                  <select
                    value={tributoPeriodo}
                    onChange={(e) =>
                      setTributoPeriodo(e.target.value as 'mes' | 'ano' | 'todos')
                    }
                    aria-label="Período de tributos por esfera"
                    className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="mes">Mês atual</option>
                    <option value="ano">Últimos 12 meses</option>
                    <option value="todos">Todas as notas</option>
                  </select>
                </div>
                <DonutChart
                  centerLabel="Esferas"
                  data={[
                    { label: 'Estadual (ICMS/ST/FCP)', value: esferasTributos.estadual, color: '#6366f1' },
                    { label: 'Federal (PIS/COFINS/IPI)', value: esferasTributos.federal, color: '#f59e0b' },
                    { label: 'Municipal (ISS)', value: esferasTributos.municipal, color: '#10b981' },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
                <h2 className="mb-4 text-base font-bold">Alíquota Efetiva Média (6 meses)</h2>
                <SimpleLineChart
                  unit="percent"
                  labels={aliquotaMensal.map((a) => a.label)}
                  series={[
                    { label: 'ICMS', color: '#6366f1', points: aliquotaMensal.map((a) => a.icms) },
                    { label: 'COFINS', color: '#0891b2', points: aliquotaMensal.map((a) => a.cofins) },
                    { label: 'PIS', color: '#f59e0b', points: aliquotaMensal.map((a) => a.pis) },
                  ]}
                />
              </div>
            </div>

            {/* Educational guide */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <div className="mb-4 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h2 className="text-base font-bold">Entenda os Tributos da NFC-e</h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    sigla: 'ICMS',
                    esfera: 'Estadual · GO',
                    texto: 'Imposto sobre circulação de mercadorias (17% a 19% em Goiás). Financia saúde, educação e infraestrutura estadual.',
                  },
                  {
                    sigla: 'ICMS ST',
                    esfera: 'Estadual · Retido',
                    texto: 'Substituição Tributária paga antecipadamente pela indústria/distribuidor (comum em bebidas e combustíveis).',
                  },
                  {
                    sigla: 'FCP',
                    esfera: 'Estadual · 1% a 2%',
                    texto: 'Fundo de Combate à Pobreza aplicado como adicional ao ICMS em itens selecionados.',
                  },
                  {
                    sigla: 'PIS',
                    esfera: 'Federal',
                    texto: 'Programa de Integração Social (0,65% a 1,65%). Financia seguro-desemprego e abono salarial.',
                  },
                  {
                    sigla: 'COFINS',
                    esfera: 'Federal',
                    texto: 'Financiamento da Seguridade Social (3% a 7,6%). Custeia SUS, INSS e assistência social.',
                  },
                  {
                    sigla: 'Aproximado',
                    esfera: 'Lei 12.741/2012',
                    texto: 'Estimativa global de todos os impostos embutidos no preço final pago pelo consumidor.',
                  },
                ].map((t) => (
                  <div
                    key={t.sigla}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-sm text-slate-900 dark:text-white">{t.sigla}</strong>
                      <span className="text-slate-500 dark:text-slate-400">{t.esfera}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {t.texto}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: ADMIN ==================== */}
        {currentTab === 'admin' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Backup & Data Management */}
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              {/* Google Drive Sync Card */}
              <div className="rounded-2xl border border-violet-200/80 bg-violet-50/50 p-4 dark:border-violet-900/60 dark:bg-violet-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Backup na Nuvem (Google Drive)
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {googleUser
                        ? `Conectado como ${googleUser.email || googleUser.displayName}`
                        : 'Entre com sua conta Google para salvar e puxar backups automaticamente.'}
                    </p>
                    {googleUser && driveBackupMeta?.modifiedTime && (
                      <p className="mt-0.5 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                        Último backup no Drive:{' '}
                        {new Date(driveBackupMeta.modifiedTime).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                  {googleUser && (
                    <button
                      type="button"
                      onClick={onLogoutGoogle}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sair
                    </button>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {googleUser ? (
                    <>
                      <button
                        type="button"
                        onClick={onRequestSaveDrive}
                        disabled={driveBusy}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                      >
                        <CloudUpload className="h-4 w-4" /> Salvar no Google Drive
                      </button>
                      <button
                        type="button"
                        onClick={onRequestRestoreDrive}
                        disabled={driveBusy}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <CloudDownload className="h-4 w-4" /> Puxar do Google Drive
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      disabled={driveBusy}
                      className="inline-flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#747775] bg-white px-4 text-xs font-semibold text-[#1f1f1f] shadow-xs hover:bg-[#f7f8f8] disabled:opacity-60 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3]"
                    >
                      <CloudUpload className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      Entrar com o Google e puxar backup
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold">Backup Local e Dados</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {todasCompras.length} nota(s) armazenada(s) localmente no navegador (IndexedDB)
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onExportCSV}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Download className="h-4 w-4" /> Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={onExportJSON}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" /> Exportar JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
                >
                  <Upload className="h-4 w-4" /> Importar JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportJSONFile(f);
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onRecategorizar}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Recategorizar produtos
                </button>
                <button
                  type="button"
                  onClick={onRestaurarExemplos}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restaurar notas de exemplo
                </button>
              </div>

              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                {confirmClearAll ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      Apagar todas as notas permanentemente?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onLimparTudo();
                        setConfirmClearAll(false);
                      }}
                      className="min-h-[36px] rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="min-h-[36px] rounded-lg px-2.5 text-xs text-slate-600 dark:text-slate-300"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-rose-200 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" /> Limpar todas as compras
                  </button>
                )}
              </div>
            </div>

            {/* Bookmarklet & Thresholds */}
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-[#161322]">
              <div>
                <h2 className="text-base font-bold">Bookmarklet SEFAZ Goiás</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Copie o código abaixo e salve como favorito para extrair notas direto da SEFAZ-GO.
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(SEFAZ_BOOKMARKLET);
                        onNotify('Bookmarklet copiado para a área de transferência!', 'success');
                      } catch {
                        onNotify('Não foi possível copiar automaticamente.', 'warning');
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    <Copy className="h-4 w-4" /> Copiar Bookmarklet
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="text-sm font-bold">Limiares de Alerta de Reposição</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Multiplicadores sobre o intervalo médio de compra de cada item
                </p>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="limiar-falta"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                    >
                      Em falta
                    </label>
                    <input
                      id="limiar-falta"
                      type="number"
                      step="0.1"
                      min="1"
                      max="3"
                      value={limiarForm.emFalta}
                      onChange={(e) =>
                        setLimiarForm((l) => ({ ...l, emFalta: parseFloat(e.target.value) || 1.2 }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="limiar-quase"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                    >
                      Quase acabando
                    </label>
                    <input
                      id="limiar-quase"
                      type="number"
                      step="0.1"
                      min="0.8"
                      max="2.5"
                      value={limiarForm.quaseAcabando}
                      onChange={(e) =>
                        setLimiarForm((l) => ({
                          ...l,
                          quaseAcabando: parseFloat(e.target.value) || 1.0,
                        }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="limiar-proximo"
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                    >
                      Em breve
                    </label>
                    <input
                      id="limiar-proximo"
                      type="number"
                      step="0.1"
                      min="0.5"
                      max="2"
                      value={limiarForm.proximo}
                      onChange={(e) =>
                        setLimiarForm((l) => ({ ...l, proximo: parseFloat(e.target.value) || 0.8 }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono-num text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateLimiares(limiarForm)}
                  className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  <Check className="h-3.5 w-3.5" /> Salvar limiares
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
