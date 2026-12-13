import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  Home,
  Landmark,
  LayoutGrid,
  LogOut,
  Monitor,
  Moon,
  PackageOpen,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MobileTabId, SegmentoId } from '../types/nfce';
import {
  SEGMENTOS,
  SEGMENTOS_CHIPS,
  buscarHistoricoProduto,
  calcularAlertasPreco,
  calcularCategoriasMes,
  calcularEvolucaoMensal,
  calcularItensDespensa,
  calcularResumoMes,
  calcularSugestoesLista,
  calcularTributosPorEsfera,
  categorizarProduto,
  filtrarCompras,
  formatCurrency,
  getTributoCompra,
  normalizarNome,
  parseBRNumber,
} from '../utils/nfceLogic';
import { SEFAZ_BOOKMARKLET } from '../data/seedData';
import type { SmartNFCViewProps } from './DesktopView';
import { DonutChart, HorizontalBarList, MonthlyBarChart, SimpleLineChart } from './Charts';

type MaisSubView = 'lista' | 'despensa' | 'tributos' | 'backup';

export function MobileAppView(props: SmartNFCViewProps) {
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
    onDespensaAddLista,
    onDespensaIgnorar,
    onExportCSV,
    onExportJSON,
    onImportJSONFile,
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

  const [activeTab, setActiveTab] = useState<MobileTabId>('inicio');
  const [maisSub, setMaisSub] = useState<MaisSubView>('lista');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'data-desc' | 'valor-desc'>('data-desc');
  const [novoItem, setNovoItem] = useState('');
  const [buscaProduto, setBuscaProduto] = useState('');
  const [produtoMercado, setProdutoMercado] = useState('');
  const [ticketMeses, setTicketMeses] = useState<6 | 12>(6);
  const [categorySheet, setCategorySheet] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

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

  const evolucao6 = useMemo(
    () => calcularEvolucaoMensal(comprasFiltradasSegmento, mesResumo, anoResumo, 6),
    [comprasFiltradasSegmento, mesResumo, anoResumo]
  );

  const evolucaoTicket = useMemo(
    () => calcularEvolucaoMensal(comprasFiltradasSegmento, mesResumo, anoResumo, ticketMeses),
    [comprasFiltradasSegmento, mesResumo, anoResumo, ticketMeses]
  );

  const comprasVisiveis = useMemo(
    () =>
      filtrarCompras(comprasFiltradasSegmento, {
        busca: searchQuery,
        periodo: 'todos',
        ordenacao: sortOrder,
      }),
    [comprasFiltradasSegmento, searchQuery, sortOrder]
  );

  const nomesAtivosLista = useMemo(
    () => new Set(listaCompras.filter((i) => !i.concluido).map((i) => i.nome.trim())),
    [listaCompras]
  );

  const sugestoes = useMemo(
    () => calcularSugestoesLista(comprasFiltradasSegmento, nomesAtivosLista, limiares),
    [comprasFiltradasSegmento, nomesAtivosLista, limiares]
  );

  const itensDespensa = useMemo(
    () =>
      calcularItensDespensa(
        comprasFiltradasSegmento,
        comprasDespensa,
        listaSuperfluos,
        3,
        categoriasManuais
      ),
    [comprasFiltradasSegmento, comprasDespensa, listaSuperfluos, categoriasManuais]
  );

  const esferas = useMemo(
    () => calcularTributosPorEsfera(comprasFiltradasSegmento),
    [comprasFiltradasSegmento]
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

  const topProdutos = useMemo(() => produtosUnicos.slice(0, 8), [produtosUnicos]);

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

  const historicoProduto = useMemo(
    () => buscarHistoricoProduto(todasCompras, buscaProduto),
    [todasCompras, buscaProduto]
  );

  const openProductHistory = (nomeProduto: string) => {
    setBuscaProduto(nomeProduto);
    setActiveTab('buscar');
  };

  const categorySheetItems = useMemo(() => {
    if (!categorySheet) return [];
    const list: Array<{ nome: string; mercado: string; qtd: string; total: number }> = [];
    resumoMes.comprasDoMes.forEach((c) => {
      c.itens.forEach((i) => {
        const cat = i.categoria || categorizarProduto(i.nome, categoriasManuais);
        if (cat !== categorySheet) return;
        list.push({
          nome: i.nome,
          mercado: c.mercado,
          qtd: i.quantidade,
          total: parseBRNumber(i.quantidade) * parseBRNumber(i.valor),
        });
      });
    });
    return list;
  }, [categorySheet, resumoMes.comprasDoMes, categoriasManuais]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoItem.trim()) return;
    onAddItemLista(novoItem.trim());
    setNovoItem('');
  };

  const mesLabel = `${String(mesResumo + 1).padStart(2, '0')}/${anoResumo}`;

  const screenTitle: Record<MobileTabId, string> = {
    inicio: 'SmartNFC',
    compras: 'Compras',
    buscar: 'Buscar Produto',
    estatisticas: 'Estatísticas',
    mais: 'Mais',
  };

  const pendentesCount = listaCompras.filter((i) => !i.concluido).length;

  return (
    /* Adapts to screen size: full edge-to-edge on smartphones (<540px), focused app-shell centered on wider screens */
    <div className="flex min-h-[100dvh] w-full justify-center bg-[#f0eef7] sm:items-center sm:py-4 dark:bg-[#08060d]">
      <div
        data-testid="mobile-app-shell"
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f8f7fc] text-slate-900 sm:h-[calc(100dvh-2rem)] sm:max-h-[860px] sm:max-w-[430px] sm:rounded-[30px] sm:border sm:border-slate-200/90 sm:shadow-2xl dark:bg-[#0d0b14] dark:text-slate-100 sm:dark:border-slate-800"
      >
        {/* Compact Sticky Mobile App Bar (54px) */}
        <header className="z-30 flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-slate-200/70 bg-white/90 px-3.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#141021]/90">
          <div className="flex min-w-0 items-center gap-2">
            <Receipt className="h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
            <h1 className="truncate font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              {screenTitle[activeTab]}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenPasteModal}
              aria-label="Importar nova nota"
              className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-violet-600 px-2.5 text-xs font-semibold text-white shadow-xs active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Nota
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 active:scale-95 dark:text-slate-300"
            >
              {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => onSwitchViewMode('desktop')}
              aria-label="Alternar para Modo Desktop"
              className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
          {/* ==================== MOBILE TAB: INÍCIO ==================== */}
          {activeTab === 'inicio' && (
            <div className="space-y-4">
              {/* Wallet-style Monthly Summary Hero Card */}
              <section className="rounded-3xl bg-violet-700 p-5 text-white shadow-md dark:bg-violet-900/90">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-violet-200">Gastos no mês</span>
                  <div className="flex items-center gap-1 rounded-xl bg-white/15 p-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeMes(-1)}
                      aria-label="Mês anterior"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white hover:bg-white/15"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="min-w-[60px] text-center font-mono-num text-xs font-semibold">
                      {mesLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeMes(1)}
                      aria-label="Mês seguinte"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white hover:bg-white/15"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 font-mono-num text-3xl font-extrabold tracking-tight">
                  {formatCurrency(resumoMes.total)}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-xs">
                  <div>
                    <div className="text-violet-200">Notas</div>
                    <div className="mt-0.5 font-mono-num font-bold">{resumoMes.qtdNotas}</div>
                  </div>
                  <div>
                    <div className="text-violet-200">Média</div>
                    <div className="mt-0.5 font-mono-num font-bold">
                      {formatCurrency(resumoMes.media)}
                    </div>
                  </div>
                  <div>
                    <div className="text-violet-200">Tributos</div>
                    <div className="mt-0.5 font-mono-num font-bold">
                      {formatCurrency(resumoMes.totalTributos)}
                    </div>
                  </div>
                </div>
              </section>

              {/* Horizontal Segment Scroller */}
              <div className="flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar">
                {SEGMENTOS_CHIPS.map((seg) => {
                  const active = segmentoAtivo === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => onChangeSegmento(seg.id)}
                      className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-2xl px-4 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? 'text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-300'
                      }`}
                      style={active ? { backgroundColor: seg.cor } : undefined}
                    >
                      {seg.nome}
                    </button>
                  );
                })}
              </div>

              {/* Compact 6-Month Evolution Chart */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold">Últimos 6 meses</h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {SEGMENTOS_CHIPS.find((s) => s.id === segmentoAtivo)?.nome}
                  </span>
                </div>
                <MonthlyBarChart
                  height={145}
                  compact
                  data={evolucao6.map((m) => ({
                    label: m.label,
                    value: m.total,
                  }))}
                />
              </section>

              {/* Simplified Top Categories / Segments */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold">
                    {segmentoAtivo === 'todos' ? 'Por Segmento' : 'Onde você gastou'}
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Toque para abrir
                  </span>
                </div>
                <HorizontalBarList
                  items={categoriasMes.slice(0, 6).map((c) => ({
                    key: c.key,
                    label: c.label,
                    value: c.valor,
                    color: c.cor,
                  }))}
                  emptyText="Sem gastos neste mês."
                  onSelect={(key) => {
                    if (segmentoAtivo === 'todos') {
                      onChangeSegmento(key as SegmentoId);
                    } else {
                      setCategorySheet(key);
                    }
                  }}
                />
              </section>

              {/* Quick Recent Purchases */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-[#161322]">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold">Últimas compras</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('compras')}
                    className="min-h-[36px] px-1 text-xs font-semibold text-violet-700 dark:text-violet-300"
                  >
                    Ver todas
                  </button>
                </div>
                {comprasFiltradasSegmento.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhuma compra registrada. Toque em + Nota abaixo.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {comprasFiltradasSegmento.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCompra(c)}
                        className="flex min-h-[58px] w-full items-center justify-between gap-3 py-2.5 text-left active:opacity-75"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {c.mercado}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {c.dataHora.split(' ')[0]} · {c.itens.length}{' '}
                            {c.itens.length === 1 ? 'item' : 'itens'}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <span className="font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                            {formatCurrency(parseBRNumber(c.total))}
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ==================== MOBILE TAB: COMPRAS ==================== */}
          {activeTab === 'compras' && (
            <div className="space-y-3">
              {/* Search + quick sort */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar mercado ou produto..."
                    aria-label="Buscar compras"
                    className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white pr-3 pl-10 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-800 dark:bg-[#161322] dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSortOrder((s) => (s === 'data-desc' ? 'valor-desc' : 'data-desc'))
                  }
                  className="min-h-[44px] shrink-0 whitespace-nowrap rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-200"
                >
                  {sortOrder === 'data-desc' ? 'Recentes' : 'Maior R$'}
                </button>
              </div>

              {/* Touch-friendly receipt feed */}
              {comprasVisiveis.length === 0 ? (
                <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#161322]">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Nenhuma nota encontrada.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPasteModal}
                    className="mt-3 min-h-[44px] rounded-2xl bg-violet-600 px-4 text-xs font-semibold text-white"
                  >
                    Importar Nota
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#161322]">
                  {comprasVisiveis.map((c) => {
                    const seg = SEGMENTOS.find((s) => s.id === c.segmento);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCompra(c)}
                        className="flex min-h-[66px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/60"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {c.mercado}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {c.dataHora.split(' ')[0]} · {seg?.nome || 'Mercado'} · {c.itens.length}{' '}
                            {c.itens.length === 1 ? 'item' : 'itens'}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                            {formatCurrency(parseBRNumber(c.total))}
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== MOBILE TAB: BUSCAR HISTÓRICO DE PRODUTO ==================== */}
          {activeTab === 'buscar' && (
            <div className="space-y-4">
              {/* Product Search Input */}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-violet-600 dark:text-violet-400" />
                <input
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={buscaProduto}
                  onChange={(e) => setBuscaProduto(e.target.value)}
                  placeholder="Buscar histórico (ex: Café, Leite, Arroz)..."
                  aria-label="Buscar histórico de produto"
                  className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-white pr-10 pl-10 text-sm text-slate-900 shadow-xs focus:border-violet-500 focus:outline-none dark:border-slate-800 dark:bg-[#161322] dark:text-slate-100"
                />
                {buscaProduto && (
                  <button
                    type="button"
                    onClick={() => setBuscaProduto('')}
                    aria-label="Limpar busca de produto"
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {!buscaProduto.trim() ? (
                <div className="space-y-4">
                  {/* Quick Frequent Product Chips */}
                  <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                    <h2 className="mb-1 text-sm font-bold">Histórico de Preços por Produto</h2>
                    <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                      Digite o nome acima ou toque em um produto frequente para ver todas as compras
                      e a evolução de preço.
                    </p>
                    {topProdutos.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        Importe notas fiscais para acompanhar o histórico dos produtos.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {topProdutos.map(([nome, freq]) => (
                          <button
                            key={nome}
                            type="button"
                            onClick={() => setBuscaProduto(nome)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <span>{nome}</span>
                            <span className="font-mono-num text-[11px] text-slate-400">
                              {freq}x
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Quick Price Alerts teaser */}
                  {alertasPreco.length > 0 && (
                    <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                      <div className="mb-2 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <h3 className="text-sm font-bold">Produtos em alta recente</h3>
                      </div>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {alertasPreco.slice(0, 4).map((a) => (
                          <button
                            key={a.nome}
                            type="button"
                            onClick={() => setBuscaProduto(a.nome)}
                            className="flex min-h-[48px] w-full items-center justify-between gap-2 py-2 text-left active:opacity-75"
                          >
                            <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {a.nome}
                            </span>
                            <span className="shrink-0 font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400">
                              +{a.variacao.toFixed(0)}% · {formatCurrency(a.ultimo)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : historicoProduto.ocorrencias.length === 0 ? (
                <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#161322]">
                  <Search className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 text-sm font-semibold">Nenhum produto encontrado</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Não encontramos compras com &ldquo;{buscaProduto}&rdquo; nas suas notas.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBuscaProduto('')}
                    className="mt-4 min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Limpar busca
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Price Summary KPI Card */}
                  <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Resumo do produto
                      </span>
                      <span className="font-mono-num text-xs font-medium text-violet-700 dark:text-violet-300">
                        {historicoProduto.ocorrencias.length}{' '}
                        {historicoProduto.ocorrencias.length === 1 ? 'compra' : 'compras'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-slate-800">
                      <div className="pr-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Média</div>
                        <div className="mt-0.5 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(historicoProduto.precoMedio)}
                        </div>
                      </div>
                      <div className="px-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Menor</div>
                        <div className="mt-0.5 font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                          {formatCurrency(historicoProduto.menorPreco)}
                        </div>
                      </div>
                      <div className="pl-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Maior</div>
                        <div className="mt-0.5 font-mono-num text-sm font-bold text-rose-600 dark:text-rose-400">
                          {formatCurrency(historicoProduto.maiorPreco)}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* All Purchases of this Product */}
                  <div className="space-y-2.5">
                    {historicoProduto.ocorrencias.map((oc, idx) => {
                      const compraOrig = todasCompras.find((c) => c.id === oc.compraId);
                      return (
                        <button
                          key={`${oc.compraId}-${oc.nome}-${idx}`}
                          type="button"
                          onClick={() => compraOrig && onSelectCompra(compraOrig)}
                          className="block w-full rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left transition-transform active:scale-[0.99] dark:border-slate-800 dark:bg-[#161322]"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 flex-1 text-xs font-bold leading-snug text-slate-900 dark:text-slate-100">
                              {oc.nome}
                            </div>
                            <div className="max-w-[48%] shrink-0 text-right text-[11px] leading-snug font-medium text-slate-500 dark:text-slate-400">
                              {oc.dataExtenso}
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
                            <div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Valor Unit.
                              </div>
                              <div className="mt-0.5 font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100">
                                {formatCurrency(oc.valor)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Qtd.
                              </div>
                              <div className="mt-0.5 font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100">
                                {oc.qtd}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Valor pago
                              </div>
                              <div className="mt-0.5 font-mono-num text-xs font-bold text-teal-700 dark:text-teal-300">
                                {formatCurrency(oc.valorPago)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Valor médio
                              </div>
                              <div className="mt-0.5 font-mono-num text-xs font-bold text-violet-700 dark:text-violet-300">
                                {formatCurrency(historicoProduto.precoMedio)}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Price Evolution Chart (when >= 2 purchases) */}
                  {historicoProduto.evolucao.length >= 2 && (
                    <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                      <h2 className="mb-2 text-sm font-bold">Evolução do Preço</h2>
                      <SimpleLineChart
                        labels={historicoProduto.evolucao.map((e) => e.label)}
                        height={150}
                        series={[
                          {
                            label: 'Preço unitário',
                            color: '#6d28d9',
                            points: historicoProduto.evolucao.map((e) => e.valor),
                          },
                        ]}
                      />
                    </section>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== MOBILE TAB: ESTATÍSTICAS ==================== */}
          {activeTab === 'estatisticas' && (
            <div className="space-y-4">
              {/* Compact Month Switcher + Product Search Shortcut */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#161322]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeMes(-1)}
                    aria-label="Mês anterior nas estatísticas"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[64px] text-center font-mono-num text-xs font-bold">
                    {mesLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeMes(1)}
                    aria-label="Próximo mês nas estatísticas"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('buscar')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-50 px-3 text-xs font-semibold text-violet-700 active:scale-95 dark:bg-violet-950/60 dark:text-violet-300"
                >
                  <Search className="h-3.5 w-3.5" />
                  Histórico de Produto
                </button>
              </div>

              {/* Segment Filter Chips */}
              <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                {SEGMENTOS_CHIPS.map((seg) => {
                  const active = segmentoAtivo === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => onChangeSegmento(seg.id as SegmentoId)}
                      className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-violet-600'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-300'
                      }`}
                    >
                      {seg.nome}
                    </button>
                  );
                })}
              </div>

              {/* 1. Gastos por Categoria / Segmento (Donut) */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                <h2 className="mb-3 text-sm font-bold">
                  {segmentoAtivo === 'todos'
                    ? `Gastos por Segmento (${mesLabel})`
                    : `Gastos por Categoria (${mesLabel})`}
                </h2>
                <DonutChart
                  stacked
                  size={164}
                  data={categoriasMes.map((c) => ({
                    label: c.label,
                    value: c.valor,
                    color: c.cor,
                  }))}
                />
              </section>

              {/* 2. Evolução do Ticket Médio */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">Evolução do Ticket Médio</h2>
                  <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-slate-900">
                    {([6, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTicketMeses(m)}
                        className={`rounded-lg px-2.5 py-1 transition-colors ${
                          ticketMeses === m
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {m}M
                      </button>
                    ))}
                  </div>
                </div>
                <SimpleLineChart
                  labels={evolucaoTicket.map((e) => e.label)}
                  height={160}
                  series={[
                    {
                      label: 'Ticket Médio',
                      color: '#6d28d9',
                      points: evolucaoTicket.map((e) => (e.qtdNotas > 0 ? e.ticketMedio : null)),
                    },
                  ]}
                />
              </section>

              {/* 3. Preço Médio por Mercado */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                <div className="mb-3 space-y-2">
                  <h2 className="text-sm font-bold">Preço Médio por Mercado</h2>
                  <select
                    value={produtoMercado || produtosUnicos[0]?.[0] || ''}
                    onChange={(e) => setProdutoMercado(e.target.value)}
                    aria-label="Selecionar produto para comparar mercados"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
              </section>

              {/* 4. Top Produtos Mais Comprados (tap opens Buscar) */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold">Mais Comprados</h2>
                  <span className="text-[11px] text-slate-400">Toque p/ histórico</span>
                </div>
                <HorizontalBarList
                  items={topProdutos.map(([nome, freq]) => ({
                    key: nome,
                    label: nome,
                    value: freq,
                    color: '#6d28d9',
                  }))}
                  formatValue={(v) => `${v}x`}
                  onSelect={(nome) => openProductHistory(nome)}
                />
              </section>

              {/* 5. Alertas de Alta de Preço */}
              <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                <div className="mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-bold">Alertas de Alta de Preço</h2>
                </div>
                {alertasPreco.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    Nenhuma alta significativa detectada.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {alertasPreco.slice(0, 6).map((a) => (
                      <button
                        key={a.nome}
                        type="button"
                        onClick={() => openProductHistory(a.nome)}
                        className="flex min-h-[52px] w-full items-center justify-between gap-2 py-2 text-left active:opacity-75"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {a.nome}
                          </div>
                          <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                            Média {formatCurrency(a.media)} → {formatCurrency(a.ultimo)}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400">
                          +{a.variacao.toFixed(0)}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ==================== MOBILE TAB: MAIS ==================== */}
          {activeTab === 'mais' && (
            <div className="space-y-4">
              {/* Segmented sub-nav */}
              <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900">
                {(
                  [
                    { id: 'lista', label: pendentesCount > 0 ? `Lista (${pendentesCount})` : 'Lista' },
                    { id: 'despensa', label: 'Despensa' },
                    { id: 'tributos', label: 'Tributos' },
                    { id: 'backup', label: 'Backup' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setMaisSub(sub.id)}
                    className={`min-h-[38px] rounded-xl px-1 text-xs font-semibold transition-colors ${
                      maisSub === sub.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {/* Sub: Lista */}
              {maisSub === 'lista' && (
                <div className="space-y-4">
                  {/* Quick Add Bar */}
                  <form onSubmit={handleQuickAdd} className="flex gap-2">
                    <input
                      type="text"
                      value={novoItem}
                      onChange={(e) => setNovoItem(e.target.value)}
                      placeholder="Adicionar item à lista..."
                      aria-label="Adicionar item na lista mobile"
                      className="min-h-[46px] flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-800 dark:bg-[#161322] dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      aria-label="Adicionar item"
                      className="flex min-h-[46px] min-w-[46px] items-center justify-center rounded-2xl bg-violet-600 text-white active:scale-95"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </form>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onGerarListaAuto}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-700 active:scale-98 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Sugerir itens
                    </button>
                    <button
                      type="button"
                      onClick={onClearListaConcluidos}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-200"
                    >
                      Limpar feitos
                    </button>
                  </div>

                  {/* Checklist */}
                  <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#161322]">
                    {listaCompras.length === 0 ? (
                      <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        Nenhum item na lista ainda.
                      </p>
                    ) : (
                      listaCompras.map((item) => (
                        <div
                          key={item.id}
                          className="flex min-h-[54px] items-center justify-between gap-2 px-4 py-2"
                        >
                          <label className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={item.concluido}
                              onChange={() => onToggleItemLista(item)}
                              className="h-5 w-5 accent-violet-600"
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
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 active:bg-rose-50 active:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Urgent Suggestions */}
                  {sugestoes.length > 0 && (
                    <section className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                      <h2 className="mb-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                        Pode estar faltando em casa
                      </h2>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {sugestoes.slice(0, 5).map((s) => (
                          <div
                            key={s.nome}
                            className="flex min-h-[50px] items-center justify-between gap-2 py-2"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium">{s.nome}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                há {Math.round(s.diasDesdeUltima)} dias · {s.freq}x
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAddItemLista(s.nome)}
                              aria-label={`Adicionar ${s.nome} à lista`}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* Sub: Despensa */}
              {maisSub === 'despensa' && (
                <div className="space-y-3">
                  {itensDespensa.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center dark:border-slate-800 dark:bg-[#161322]">
                      <PackageOpen className="mx-auto h-7 w-7 text-slate-400" />
                      <p className="mt-2 text-sm font-medium">Despensa vazia</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Abra qualquer compra na aba Compras e toque em &ldquo;Adicionar à
                        despensa&rdquo;.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {itensDespensa.map((item) => (
                        <div
                          key={item.nome}
                          className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#161322]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold">{item.nome}</div>
                              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {item.categoria} · Qtd{' '}
                                {item.quantidadeComprada.toFixed(1).replace('.', ',')} ·{' '}
                                {item.freqTotal}x
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => onDespensaAddLista(item.nome)}
                              className="min-h-[40px] flex-1 rounded-xl bg-teal-600 text-xs font-semibold text-white"
                            >
                              Acabou · Ir p/ Lista
                            </button>
                            <button
                              type="button"
                              onClick={() => onDespensaIgnorar(item.nome)}
                              className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              Ignorar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub: Tributos */}
              {maisSub === 'tributos' && (
                <div className="space-y-3">
                  <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Landmark className="h-4 w-4 text-rose-500" />
                      Tributos em {mesLabel}
                    </div>
                    <div className="mt-1 font-mono-num text-2xl font-bold text-rose-600 dark:text-rose-400">
                      {formatCurrency(resumoMes.totalTributos)}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {resumoMes.total > 0
                        ? `${((resumoMes.totalTributos / resumoMes.total) * 100).toFixed(1)}% do total gasto no mês`
                        : 'Sem notas neste mês'}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                    <h3 className="mb-3 text-sm font-bold">Para onde foi o imposto</h3>
                    <HorizontalBarList
                      items={[
                        {
                          key: 'estadual',
                          label: 'Estadual (ICMS / ST / FCP)',
                          value: esferas.estadual,
                          color: '#6366f1',
                        },
                        {
                          key: 'federal',
                          label: 'Federal (PIS / COFINS)',
                          value: esferas.federal,
                          color: '#f59e0b',
                        },
                        {
                          key: 'municipal',
                          label: 'Municipal (ISS)',
                          value: esferas.municipal,
                          color: '#10b981',
                        },
                      ].filter((x) => x.value > 0)}
                      emptyText="Sem detalhamento por esfera."
                    />
                  </div>

                  <div className="divide-y divide-slate-100 rounded-3xl border border-slate-200/80 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#161322]">
                    {comprasFiltradasSegmento.slice(0, 5).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCompra(c)}
                        className="flex min-h-[54px] w-full items-center justify-between gap-2 py-2.5 text-left"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold">{c.mercado}</div>
                          <div className="text-[11px] text-slate-500">
                            {c.dataHora.split(' ')[0]}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400">
                          {formatCurrency(getTributoCompra(c))}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sub: Backup */}
              {maisSub === 'backup' && (
                <div className="space-y-3">
                  {/* Google Drive Cloud Backup Card */}
                  <div className="space-y-3 rounded-3xl border border-violet-200/80 bg-white p-4 dark:border-violet-900/60 dark:bg-[#161322]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Google Drive
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {googleUser
                            ? googleUser.email || googleUser.displayName || 'Conta conectada'
                            : 'Conecte sua conta Google para sincronizar'}
                        </p>
                        {googleUser && driveBackupMeta?.modifiedTime && (
                          <p className="mt-0.5 font-mono-num text-[11px] text-slate-400">
                            Último salvo:{' '}
                            {new Date(driveBackupMeta.modifiedTime).toLocaleString('pt-BR')}
                          </p>
                        )}
                      </div>
                      {googleUser && (
                        <button
                          type="button"
                          onClick={onLogoutGoogle}
                          aria-label="Sair da conta Google"
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Sair
                        </button>
                      )}
                    </div>

                    {googleUser ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={onRequestSaveDrive}
                          disabled={driveBusy}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-violet-600 px-3 text-xs font-semibold text-white active:scale-98 disabled:opacity-60"
                        >
                          <CloudUpload className="h-4 w-4" /> Salvar Drive
                        </button>
                        <button
                          type="button"
                          onClick={onRequestRestoreDrive}
                          disabled={driveBusy}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 active:scale-98 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <CloudDownload className="h-4 w-4" /> Puxar Drive
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        disabled={driveBusy}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#747775] bg-white px-4 text-xs font-semibold text-[#1f1f1f] shadow-xs active:scale-98 disabled:opacity-60 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3]"
                      >
                        <CloudUpload className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        Entrar com o Google e puxar backup
                      </button>
                    )}
                  </div>

                  {/* Local Backup Card */}
                  <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#161322]">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {todasCompras.length} nota(s) salva(s) neste dispositivo.
                    </div>
                    <button
                      type="button"
                      onClick={onExportJSON}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 text-xs font-semibold text-white"
                    >
                      <Download className="h-4 w-4" /> Exportar Backup JSON
                    </button>
                    <button
                      type="button"
                      onClick={onExportCSV}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 text-xs font-semibold text-white"
                    >
                      <Download className="h-4 w-4" /> Exportar Planilha CSV
                    </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                  >
                    <Upload className="h-4 w-4" /> Importar Backup JSON
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportJSONFile(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(SEFAZ_BOOKMARKLET);
                        onNotify('Bookmarklet copiado!', 'success');
                      } catch {
                        onNotify('Copie o bookmarklet no modo Desktop.', 'warning');
                      }
                    }}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Copy className="h-4 w-4" /> Copiar Bookmarklet SEFAZ
                  </button>
                    <button
                      type="button"
                      onClick={onRestaurarExemplos}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restaurar notas de exemplo
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Native Bottom Tab Bar (64px) — 5 clean thumb-zone tabs */}
        <nav
          aria-label="Navegação mobile"
          className="z-30 grid h-[64px] shrink-0 grid-cols-5 items-center border-t border-slate-200/80 bg-white/95 px-1 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#141021]/95"
        >
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            aria-current={activeTab === 'inicio' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'inicio'
                ? 'text-violet-700 dark:text-violet-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Início</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('compras')}
            aria-current={activeTab === 'compras' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'compras'
                ? 'text-violet-700 dark:text-violet-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Receipt className="h-5 w-5" />
            <span>Compras</span>
          </button>

          {/* Center Search Action: Buscar Histórico de Produto (Lupa) */}
          <button
            type="button"
            onClick={() => setActiveTab('buscar')}
            aria-label="Buscar histórico de produto"
            aria-current={activeTab === 'buscar' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'buscar'
                ? 'text-violet-700 dark:text-violet-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span
              className={`flex h-8 w-10 items-center justify-center rounded-xl transition-colors ${
                activeTab === 'buscar'
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/30'
                  : 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
              }`}
            >
              <Search className="h-[18px] w-[18px]" />
            </span>
            <span>Buscar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('estatisticas')}
            aria-current={activeTab === 'estatisticas' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'estatisticas'
                ? 'text-violet-700 dark:text-violet-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>Estatísticas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('mais')}
            aria-current={activeTab === 'mais' ? 'page' : undefined}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'mais'
                ? 'text-violet-700 dark:text-violet-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
            <span>Mais</span>
          </button>
        </nav>

        {/* Category Drilldown Bottom Sheet */}
        {categorySheet && (
          <div
            className="absolute inset-0 z-40 flex items-end bg-slate-950/50 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={`Itens da categoria ${categorySheet}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setCategorySheet(null);
            }}
          >
            <div className="flex max-h-[75%] w-full flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-[#161322]">
              <div className="flex justify-center pt-2.5 pb-1">
                <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold">{categorySheet}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {categorySheetItems.length} item(ns) em {mesLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCategorySheet(null)}
                  aria-label="Fechar detalhes da categoria"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5 py-2 dark:divide-slate-800">
                {categorySheetItems.map((it, idx) => (
                  <div key={`${it.nome}-${idx}`} className="flex items-center justify-between py-3">
                    <div className="min-w-0 pr-3">
                      <div className="truncate text-sm font-medium">{it.nome}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {it.mercado} · Qtd {it.qtd}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-num text-sm font-semibold">
                      {formatCurrency(it.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
