import { useEffect, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  PackageCheck,
  PackagePlus,
  Receipt,
  Scale,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Compra, CompraDespensaEntry, ItemCompra } from '../types/nfce';
import {
  CSOSN_INFO,
  CST_ICMS_INFO,
  ORIGEM_MERCADORIA_INFO,
  TODAS_CATEGORIAS,
  categorizarProduto,
  formatCurrency,
  gerarLinkNfce,
  parseBRNumber,
  resolverCnpjEndereco,
} from '../utils/nfceLogic';

interface ReceiptDetailModalProps {
  compra: Compra | null;
  isMobile: boolean;
  despensaEntry?: CompraDespensaEntry;
  categoriasManuais: Record<string, string>;
  onClose: () => void;
  onToggleCompraDespensa: (id: number) => void;
  onToggleItemDespensa: (id: number, idx: number) => void;
  onSetAllItensDespensa: (id: number, includeAll: boolean) => void;
  onSaveCategoriaManual: (produtoNome: string, categoria: string) => void;
  onDeleteCompra: (id: number) => void;
}

export function ReceiptDetailModal({
  compra,
  isMobile,
  despensaEntry,
  categoriasManuais,
  onClose,
  onToggleCompraDespensa,
  onToggleItemDespensa,
  onSetAllItensDespensa,
  onSaveCategoriaManual,
  onDeleteCompra,
}: ReceiptDetailModalProps) {
  const [selectedTaxItem, setSelectedTaxItem] = useState<ItemCompra | null>(null);
  const [editingCatItem, setEditingCatItem] = useState<string | null>(null);
  const [selectedCat, setSelectedCat] = useState<string>('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!compra) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedTaxItem) {
        setSelectedTaxItem(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [compra, selectedTaxItem, onClose]);

  if (!compra) return null;

  const { cnpj, endereco } = resolverCnpjEndereco(compra);
  const linkNfce = gerarLinkNfce(compra.chave, compra.urlNFCe);
  const naDesp = !!despensaEntry?.incluir;
  const excluidos = despensaEntry?.itensExcluidos || [];
  const incluidosCount = naDesp ? compra.itens.length - excluidos.length : 0;

  const isItemInDespensa = (idx: number) => naDesp && !excluidos.includes(idx);

  const openCatEditor = (item: ItemCompra) => {
    setEditingCatItem(item.nome);
    setSelectedCat(item.categoria || categorizarProduto(item.nome, categoriasManuais));
  };

  const handleSaveCat = () => {
    if (editingCatItem && selectedCat) {
      onSaveCategoriaManual(editingCatItem, selectedCat);
      setEditingCatItem(null);
    }
  };

  const renderTaxDetails = (item: ItemCompra) => {
    const t = item.tributos || {};
    const cstNum = t.cst ? (String(t.cst).match(/^(\d+)/) || [])[1] || null : null;
    const isCSOSN = cstNum && cstNum.length === 3;
    const info = isCSOSN ? CSOSN_INFO[cstNum] : cstNum ? CST_ICMS_INFO[cstNum] : null;
    const origemCod = t.origem ? (String(t.origem).match(/^(\d+)/) || [])[1] : null;
    const origemDesc = origemCod
      ? ORIGEM_MERCADORIA_INFO[origemCod] || t.origem
      : t.origem || 'Não informada';

    const fmtVal = (v?: number) => (typeof v === 'number' ? formatCurrency(v) : '–');
    const fmtPct = (v?: number) => (typeof v === 'number' && v > 0 ? `${v.toFixed(2)}%` : '–');

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
              Detalhamento fiscal da mercadoria
            </p>
            <h4 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
              {item.nome}
            </h4>
            <p className="mt-0.5 font-mono-num text-xs text-slate-500 dark:text-slate-400">
              {item.quantidade} {item.unidade || 'UN'} × R$ {item.valor}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTaxItem(null)}
            className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Voltar à nota
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'Código', val: t.codigo || '–' },
            { label: 'NCM', val: t.ncm || '–' },
            { label: 'CFOP', val: t.cfop || '–' },
            { label: 'CEST', val: t.cest || '–' },
          ].map((f) => (
            <div
              key={f.label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{f.label}</div>
              <div className="mt-0.5 font-mono-num text-xs font-semibold text-slate-900 dark:text-slate-100">
                {f.val}
              </div>
            </div>
          ))}
        </div>

        {cstNum && (
          <div className="rounded-2xl border border-violet-200/80 bg-violet-50/60 p-3.5 dark:border-violet-900/60 dark:bg-violet-950/30">
            <div className="flex items-center justify-between gap-2 text-xs">
              <strong className="text-slate-900 dark:text-slate-100">
                {isCSOSN ? 'CSOSN' : 'CST'} {cstNum} · {info?.desc || 'Situação tributária'}
              </strong>
              <span className="text-slate-500 dark:text-slate-400">
                {isCSOSN ? 'Simples Nacional' : 'Regime Normal'}
              </span>
            </div>
            {info && (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                {info.obs} ICMS próprio na nota: <strong>{info.icmsProprio}</strong>.
              </p>
            )}
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Origem: {origemCod ? `${origemCod} — ${origemDesc}` : origemDesc}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">ICMS</div>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Base</span>
                <span className="font-mono-num">{fmtVal(t.icmsBase)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Alíquota</span>
                <span className="font-mono-num">{fmtPct(t.icmsAliquota)}</span>
              </div>
              <div className="flex justify-between font-semibold text-teal-700 dark:text-teal-300">
                <span>Valor</span>
                <span className="font-mono-num">{fmtVal(t.icms)}</span>
              </div>
              {(t.icmsST || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">ICMS ST</span>
                  <span className="font-mono-num">{fmtVal(t.icmsST)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">PIS</div>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Base</span>
                <span className="font-mono-num">{fmtVal(t.pisBase)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Alíquota</span>
                <span className="font-mono-num">{fmtPct(t.pisAliquota)}</span>
              </div>
              <div className="flex justify-between font-semibold text-teal-700 dark:text-teal-300">
                <span>Valor</span>
                <span className="font-mono-num">{fmtVal(t.pis)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">COFINS</div>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Base</span>
                <span className="font-mono-num">{fmtVal(t.cofinsBase)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Alíquota</span>
                <span className="font-mono-num">{fmtPct(t.cofinsAliquota)}</span>
              </div>
              <div className="flex justify-between font-semibold text-teal-700 dark:text-teal-300">
                <span>Valor</span>
                <span className="font-mono-num">{fmtVal(t.cofins)}</span>
              </div>
            </div>
          </div>
        </div>

        {(t.aproximado || 0) > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-600 dark:text-slate-300">
              Tributos aproximados (Lei 12.741/2012)
            </span>
            <strong className="font-mono-num text-sm text-rose-600 dark:text-rose-400">
              {formatCurrency(t.aproximado!)}
            </strong>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-slate-950/55 backdrop-blur-xs ${
        isMobile ? 'items-end justify-center' : 'items-center justify-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes da compra em ${compra.mercado}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex max-h-[90dvh] w-full flex-col bg-white text-slate-900 shadow-2xl dark:bg-[#161322] dark:text-slate-100 ${
          isMobile
            ? 'max-w-[430px] rounded-t-3xl border-t border-slate-200 dark:border-slate-800'
            : 'max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800'
        }`}
      >
        {/* Mobile grab handle */}
        {isMobile && (
          <div className="flex justify-center pt-2.5 pb-1">
            <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <Receipt className="h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold">{compra.mercado}</h3>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {compra.dataHora || 'Sem data'} · Nota {compra.numero || '–'} ·{' '}
                {compra.itens.length} {compra.itens.length === 1 ? 'item' : 'itens'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes da compra"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {selectedTaxItem ? (
            renderTaxDetails(selectedTaxItem)
          ) : (
            <div className="space-y-4">
              {/* Top summary strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/70">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Total da compra
                  </span>
                  <div className="font-mono-num text-2xl font-bold text-teal-700 dark:text-teal-300">
                    {formatCurrency(parseBRNumber(compra.total))}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{compra.formaPagamento || 'Pagamento não informado'}</span>
                    {compra.tributos && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Tributos R$ {compra.tributos}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleCompraDespensa(compra.id)}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                      naDesp
                        ? 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200'
                        : 'bg-violet-600 text-white hover:bg-violet-700'
                    }`}
                  >
                    {naDesp ? (
                      <>
                        <PackageCheck className="h-4 w-4" /> Na despensa ({incluidosCount}/
                        {compra.itens.length})
                      </>
                    ) : (
                      <>
                        <PackagePlus className="h-4 w-4" /> Adicionar à despensa
                      </>
                    )}
                  </button>

                  {linkNfce !== '#' && (
                    <a
                      href={linkNfce}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Acessar NFCE
                    </a>
                  )}
                </div>
              </div>

              {/* Despensa bulk actions if active */}
              {naDesp && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">
                    Selecione quais itens participam do controle da despensa:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSetAllItensDespensa(compra.id, true)}
                      className="rounded-lg px-2.5 py-1 font-medium text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/40"
                    >
                      Marcar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetAllItensDespensa(compra.id, false)}
                      className="rounded-lg px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Desmarcar todos
                    </button>
                  </div>
                </div>
              )}

              {/* Inline category editor */}
              {editingCatItem && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900 dark:bg-violet-950/30">
                  <Tag className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    Categoria para <strong>{editingCatItem}</strong>
                  </span>
                  <select
                    value={selectedCat}
                    onChange={(e) => setSelectedCat(e.target.value)}
                    aria-label="Escolher categoria do produto"
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {TODAS_CATEGORIAS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSaveCat}
                    className="min-h-[38px] rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCatItem(null)}
                    className="min-h-[38px] rounded-lg px-2 text-xs text-slate-600 hover:bg-slate-200/60 dark:text-slate-300"
                  >
                    Cancelar
                  </button>
                </div>
              )}

              {/* Items: Mobile cards vs Desktop table */}
              {isMobile ? (
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                  {compra.itens.map((item, idx) => {
                    const qtd = parseBRNumber(item.quantidade);
                    const val = parseBRNumber(item.valor);
                    const cat = item.categoria || categorizarProduto(item.nome, categoriasManuais);
                    const hasTax =
                      !!item.tributos?.cst ||
                      (item.tributos?.icms || 0) > 0 ||
                      (item.tributos?.aproximado || 0) > 0;
                    return (
                      <div key={`${item.nome}-${idx}`} className="flex items-start gap-3 p-3.5">
                        {naDesp && (
                          <input
                            type="checkbox"
                            checked={isItemInDespensa(idx)}
                            onChange={() => onToggleItemDespensa(compra.id, idx)}
                            aria-label={`Incluir ${item.nome} na despensa`}
                            className="mt-1 h-5 w-5 rounded accent-violet-600"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                            {item.nome}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono-num">
                              {item.quantidade} × R$ {item.valor}
                            </span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => openCatEditor(item)}
                              className="underline decoration-dotted underline-offset-2 hover:text-violet-600 dark:hover:text-violet-300"
                            >
                              {cat}
                            </button>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {formatCurrency(qtd * val)}
                          </span>
                          {hasTax && (
                            <button
                              type="button"
                              onClick={() => setSelectedTaxItem(item)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/50"
                            >
                              <Scale className="h-3 w-3" /> Fiscal
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                      <tr>
                        {naDesp && <th className="px-3 py-2.5 text-center font-medium">Desp.</th>}
                        <th className="px-3 py-2.5 font-medium">Produto</th>
                        <th className="px-3 py-2.5 font-medium">Categoria</th>
                        <th className="px-3 py-2.5 text-right font-medium">Qtd</th>
                        <th className="px-3 py-2.5 text-right font-medium">Unit.</th>
                        <th className="px-3 py-2.5 text-right font-medium">Total</th>
                        <th className="px-3 py-2.5 text-right font-medium">ICMS / CST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {compra.itens.map((item, idx) => {
                        const qtd = parseBRNumber(item.quantidade);
                        const val = parseBRNumber(item.valor);
                        const cat =
                          item.categoria || categorizarProduto(item.nome, categoriasManuais);
                        const cstNum = item.tributos?.cst
                          ? (String(item.tributos.cst).match(/^(\d+)/) || [])[1]
                          : null;
                        const icmsVal = item.tributos?.icms || 0;
                        return (
                          <tr
                            key={`${item.nome}-${idx}`}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            {naDesp && (
                              <td className="px-3 py-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={isItemInDespensa(idx)}
                                  onChange={() => onToggleItemDespensa(compra.id, idx)}
                                  aria-label={`Incluir ${item.nome} na despensa`}
                                  className="h-4 w-4 cursor-pointer accent-violet-600"
                                />
                              </td>
                            )}
                            <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                              {item.nome}
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => openCatEditor(item)}
                                title="Clique para alterar a categoria"
                                className="text-slate-600 underline decoration-dotted underline-offset-2 hover:text-violet-700 dark:text-slate-300 dark:hover:text-violet-300"
                              >
                                {cat}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono-num text-slate-600 dark:text-slate-300">
                              {item.quantidade}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono-num text-slate-600 dark:text-slate-300">
                              R$ {item.valor}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                              {formatCurrency(qtd * val)}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {cstNum || icmsVal > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedTaxItem(item)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-mono-num text-[11px] font-medium text-violet-700 hover:bg-violet-50 dark:border-slate-700 dark:text-violet-300 dark:hover:bg-violet-950/50"
                                >
                                  {[
                                    icmsVal > 0 ? formatCurrency(icmsVal) : '',
                                    cstNum ? `CST ${cstNum}` : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </button>
                              ) : (
                                <span className="text-slate-400">–</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Fiscal metadata */}
              <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 p-3.5 text-xs sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">CNPJ: </span>
                  <span className="font-mono-num font-medium">{cnpj || '–'}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Descontos: </span>
                  <span className="font-mono-num font-medium">R$ {compra.descontos || '0,00'}</span>
                </div>
                {endereco && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 dark:text-slate-400">Endereço: </span>
                    <span className="font-medium">{endereco}</span>
                  </div>
                )}
                {compra.chave && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 dark:text-slate-400">Chave NFC-e: </span>
                    <span className="break-all font-mono-num text-[11px] text-slate-600 dark:text-slate-300">
                      {compra.chave}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer delete action */}
              <div className="flex items-center justify-between pt-1">
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      Excluir esta nota?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCompra(compra.id);
                        onClose();
                      }}
                      className="min-h-[36px] rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[36px] rounded-lg px-2.5 text-xs text-slate-600 dark:text-slate-300"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" /> Excluir nota
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <CheckSquare className="h-3.5 w-3.5" /> Concluir
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
