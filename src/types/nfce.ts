export type SegmentoId =
  | 'todos'
  | 'mercado'
  | 'farmacia'
  | 'shopping'
  | 'posto'
  | 'restaurante'
  | 'outros';

export type RealSegmentoId = Exclude<SegmentoId, 'todos'>;

export type ViewMode = 'desktop' | 'mobile';

export type DesktopTabId =
  | 'home'
  | 'compras'
  | 'lista'
  | 'despensa'
  | 'estatisticas'
  | 'tributos'
  | 'admin';

export type MobileTabId = 'inicio' | 'compras' | 'buscar' | 'estatisticas' | 'mais';

export interface TributosItem {
  icms?: number;
  icmsBase?: number;
  icmsAliquota?: number;
  icmsST?: number;
  icmsSTBase?: number;
  fcp?: number;
  fcpPercent?: number;
  pis?: number;
  pisBase?: number;
  pisAliquota?: number;
  pisCST?: string;
  cofins?: number;
  cofinsBase?: number;
  cofinsAliquota?: number;
  cofinsCST?: string;
  aproximado?: number;
  cst?: string;
  origem?: string;
  cfop?: string;
  ncm?: string;
  cest?: string;
  codigo?: string;
}

export interface ItemCompra {
  nome: string;
  quantidade: string;
  valor: string;
  unidade?: string;
  categoria?: string;
  tributos?: TributosItem;
}

export interface TributosDetalhados {
  baseICMS?: string;
  icms?: string;
  icmsDesonerado?: string;
  fcp?: string;
  baseICMSST?: string;
  icmsST?: string;
  valorProdutos?: string;
  frete?: string;
  seguro?: string;
  descontos?: string;
  ii?: string;
  ipi?: string;
  pis?: string;
  cofins?: string;
  iss?: string;
  issqn?: string;
  aproximado?: string;
  valorTotalNFe?: string;
}

export interface Compra {
  id: number;
  segmento: RealSegmentoId;
  chave: string;
  numero: string;
  dataHora: string;
  mercado: string;
  cnpj: string;
  endereco: string;
  itens: ItemCompra[];
  total: string;
  valorTotalNota?: string;
  descontos?: string;
  valorAPagar?: string;
  formaPagamento?: string;
  valorPago?: string;
  troco?: string;
  tributos?: string;
  tributosDetalhados?: TributosDetalhados | null;
  urlQRCode?: string;
  urlNFCe?: string;
  indicadorPagamento?: string;
  tipoIntegracao?: string;
  cnpjCredenciadora?: string;
  bandeiraCartao?: string;
  numeroAutorizacao?: string;
}

export interface ItemLista {
  id: number;
  nome: string;
  concluido: boolean;
}

export interface CompraDespensaEntry {
  incluir: boolean;
  itensExcluidos: number[];
}

export interface LimiaresAlerta {
  emFalta: number;
  quaseAcabando: number;
  proximo: number;
}

export interface FiltroCompras {
  busca: string;
  periodo: 'todos' | 'mes' | '30' | '90' | 'ano';
  ordenacao:
    | 'data-desc'
    | 'data-asc'
    | 'valor-desc'
    | 'valor-asc'
    | 'mercado-asc'
    | 'mercado-desc';
}

export interface SegmentoMeta {
  id: SegmentoId;
  nome: string;
  cor: string;
}

export interface StatusToast {
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

export interface SugestaoLista {
  nome: string;
  freq: number;
  diasDesdeUltima: number;
  intervalo: number | null;
  status: 'em-falta' | 'quase-acabando' | 'proximo' | 'frequente';
}

export interface ItemDespensaAgregado {
  nome: string;
  categoria: string;
  quantidadeComprada: number;
  ultimaData: string;
  freqTotal: number;
  intervaloMediana: number | null;
  confiavel: boolean;
  dataPrevistaAuto: string;
}
