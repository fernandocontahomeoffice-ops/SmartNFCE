import type {
  Compra,
  CompraDespensaEntry,
  DesktopTabId,
  FiltroCompras,
  ItemCompra,
  ItemDespensaAgregado,
  LimiaresAlerta,
  RealSegmentoId,
  SegmentoId,
  SegmentoMeta,
  SugestaoLista,
} from '../types/nfce';

export const SEGMENTOS: SegmentoMeta[] = [
  { id: 'mercado', nome: 'Mercado', cor: '#6d28d9' },
  { id: 'farmacia', nome: 'Farmácia', cor: '#0d9488' },
  { id: 'shopping', nome: 'Shopping', cor: '#db2777' },
  { id: 'posto', nome: 'Posto', cor: '#d97706' },
  { id: 'restaurante', nome: 'Restaurante', cor: '#dc2626' },
  { id: 'outros', nome: 'Outros', cor: '#64748b' },
];

export const SEGMENTO_TODOS: SegmentoMeta = {
  id: 'todos',
  nome: 'Todos',
  cor: '#1e1b4b',
};

export const SEGMENTOS_CHIPS: SegmentoMeta[] = [SEGMENTO_TODOS, ...SEGMENTOS];

export const ABAS_POR_SEGMENTO: Record<SegmentoId, DesktopTabId[]> = {
  todos: ['home', 'compras', 'lista', 'despensa', 'estatisticas', 'tributos', 'admin'],
  mercado: ['home', 'compras', 'lista', 'despensa', 'estatisticas', 'tributos', 'admin'],
  farmacia: ['home', 'compras', 'lista', 'despensa', 'estatisticas', 'tributos', 'admin'],
  shopping: ['home', 'compras', 'lista', 'estatisticas', 'tributos', 'admin'],
  posto: ['home', 'compras', 'estatisticas', 'tributos', 'admin'],
  restaurante: ['home', 'compras', 'estatisticas', 'tributos', 'admin'],
  outros: ['home', 'compras', 'estatisticas', 'tributos', 'admin'],
};

export const TODAS_CATEGORIAS = [
  'Mercearia',
  'Biscoitos / Wafer',
  'Chocolates / Doces',
  'Salgadinhos / Snacks',
  'Higiene',
  'Limpeza',
  'Hortifruti',
  'Carnes',
  'Laticínios',
  'Bebidas',
  'Padaria',
  'Congelados',
  'Matinais',
  'Farmácia',
  'Combustível',
  'Outros',
] as const;

export const CORES_CATEGORIA: Record<string, string> = {
  Mercearia: '#6366f1',
  'Biscoitos / Wafer': '#8b5cf6',
  'Chocolates / Doces': '#a855f7',
  'Salgadinhos / Snacks': '#d946ef',
  Higiene: '#ec4899',
  Limpeza: '#f43f5e',
  Hortifruti: '#16a34a',
  Carnes: '#dc2626',
  Laticínios: '#d97706',
  Bebidas: '#0891b2',
  Padaria: '#ca8a04',
  Congelados: '#2563eb',
  Matinais: '#0d9488',
  Farmácia: '#10b981',
  Combustível: '#ea580c',
  Outros: '#64748b',
};

export const CST_ICMS_INFO: Record<string, { desc: string; icmsProprio: string; obs: string }> = {
  '00': { desc: 'Tributada integralmente', icmsProprio: 'Sim', obs: 'ICMS destacado normalmente na nota fiscal.' },
  '10': { desc: 'Tributada + ICMS por substituição', icmsProprio: 'Sim (parcial)', obs: 'ICMS próprio + cobrança de substituição tributária.' },
  '20': { desc: 'Com redução de base de cálculo', icmsProprio: 'Sim (reduzido)', obs: 'Base de cálculo do ICMS reduzida.' },
  '30': { desc: 'Isenta/Não tributada + ICMS ST', icmsProprio: 'Não', obs: 'ICMS cobrado por substituição tributária antes.' },
  '40': { desc: 'Isenta', icmsProprio: 'Não', obs: 'Produto isento de ICMS nesta operação.' },
  '41': { desc: 'Não tributada', icmsProprio: 'Não', obs: 'Operação não tributada pelo ICMS.' },
  '50': { desc: 'Suspensão', icmsProprio: 'Não', obs: 'ICMS suspenso — será cobrado em outra etapa.' },
  '51': { desc: 'Diferimento', icmsProprio: 'Não', obs: 'ICMS diferido para outra fase da cadeia.' },
  '60': { desc: 'ICMS ST cobrado anteriormente', icmsProprio: 'Não', obs: 'Imposto já pago pelo fabricante/distribuidor.' },
  '70': { desc: 'Com redução + ICMS ST', icmsProprio: 'Sim (reduzido + ST)', obs: 'Redução de base + substituição tributária.' },
  '90': { desc: 'Outras', icmsProprio: 'Varia', obs: 'Outras situações não previstas nos demais códigos.' },
};

export const CSOSN_INFO: Record<string, { desc: string; icmsProprio: string; obs: string }> = {
  '101': { desc: 'Simples Nacional com crédito', icmsProprio: 'Sim (crédito)', obs: 'Permite aproveitamento de crédito de ICMS.' },
  '102': { desc: 'Simples Nacional sem crédito', icmsProprio: 'Não', obs: 'Não permite aproveitamento de crédito de ICMS.' },
  '103': { desc: 'Isenção Simples Nacional (faixa)', icmsProprio: 'Não', obs: 'Isenção para faixa de receita bruta.' },
  '201': { desc: 'Simples + crédito + ST', icmsProprio: 'Sim (parcial)', obs: 'Crédito de ICMS + substituição tributária.' },
  '202': { desc: 'Simples sem crédito + ST', icmsProprio: 'Não', obs: 'Sem crédito + substituição tributária.' },
  '203': { desc: 'Isenção + ST', icmsProprio: 'Não', obs: 'Isenção por faixa + substituição tributária.' },
  '300': { desc: 'Imune', icmsProprio: 'Não', obs: 'Imunidade tributária do ICMS.' },
  '400': { desc: 'Não tributada', icmsProprio: 'Não', obs: 'Operação não tributada pelo Simples Nacional.' },
  '500': { desc: 'ICMS ST cobrado antes', icmsProprio: 'Não', obs: 'ICMS substituído ou antecipado, já recolhido.' },
  '900': { desc: 'Outros', icmsProprio: 'Varia', obs: 'Outras situações do Simples Nacional.' },
};

export const ORIGEM_MERCADORIA_INFO: Record<string, string> = {
  '0': 'Nacional',
  '1': 'Estrangeira — Importação direta',
  '2': 'Estrangeira — Adquirida no mercado interno',
  '3': 'Nacional, conteúdo de importação > 40% e ≤ 70%',
  '4': 'Nacional, produção conforme processos produtivos básicos',
  '5': 'Nacional, conteúdo de importação ≤ 40%',
  '6': 'Estrangeira — Importação direta, sem similar nacional',
  '7': 'Estrangeira — Mercado interno, sem similar nacional',
  '8': 'Nacional, conteúdo de importação > 70%',
};

const CATEGORIAS_KEYWORDS: Record<string, string[]> = {
  Combustível: ['gasolina', 'etanol', 'diesel', 'aditivada', 'combustivel', 'gnv'],
  Farmácia: [
    'dipirona', 'paracetamol', 'ibuprofeno', 'dorflex', 'neosaldina', 'vitamina',
    'omeprazol', 'losartana', 'antigripal', 'xarope', 'pomada', 'band-aid', 'curativo',
    'termometro', 'alcool 70', 'soro fisiologico', 'colirio', 'comprimido', 'capsula',
  ],
  'Biscoitos / Wafer': [
    'biscoito', 'bolacha', 'wafer', 'waffer', 'rosquinha', 'sequilho',
    'cream cracker', 'club social', 'passatempo', 'trakinas', 'negresco', 'bono', 'bauducco',
  ],
  'Chocolates / Doces': [
    'chocolate', 'bombom', 'bombons', 'trufa', 'brigadeiro', 'doce de leite',
    'goiabada', 'pacoca', 'paçoca', 'lacta', 'garoto', 'hershey', 'kit kat',
    'kitkat', 'suflair', 'diamante negro', 'laka', 'sonho de valsa', 'ouro branco',
    'prestigio', 'prestígio', 'bis xtra', 'bis ',
  ],
  'Salgadinhos / Snacks': [
    'salgadinho', 'snack', 'batata chips', 'batata palha', 'cheetos', 'doritos',
    'ruffles', 'pringles', 'lays', 'fandangos', 'yokitos', 'torcida', 'amendoim',
    'castanha', 'takis',
  ],
  Higiene: [
    'sabonete', 'shampoo', 'xampu', 'condicionador', 'creme dental', 'pasta de dente',
    'escova de dente', 'esc.dental', 'fio dental', 'enxaguante', 'desodorante',
    'papel higienico', 'papel hig', 'absorvente', 'lamina', 'prestobarba', 'algodao',
    'cotonete', 'fralda', 'lenco umedecido', 'hidratante', 'protetor solar', 'dove',
    'rexona', 'nivea', 'colgate', 'oral-b', 'sorriso', 'gillette', 'protex', 'francis',
  ],
  Limpeza: [
    'detergente', 'det.liq', 'det.po', 'sabao', 'sabão', 'amaciante', 'desinfetante',
    'desinf.', 'agua sanitaria', 'água sanitária', 'cloro', 'lustra moveis', 'esponja',
    'pano de chao', 'vassoura', 'rodo', 'saco de lixo', 'saco lixo', 'bombril',
    'multiuso', 'alvejante', 'lava roupa', 'veja', 'cif', 'lysoform', 'pinho sol',
    'ype', 'ypê', 'mr musculo',
  ],
  Hortifruti: [
    'banana', 'maca', 'maçã', 'laranja', 'uva', 'mamao', 'mamão', 'abacaxi',
    'melancia', 'melao', 'melão', 'morango', 'pessego', 'ameixa', 'abacate',
    'manga', 'kiwi', 'tomate', 'cebola', 'alho', 'batata', 'cenoura', 'alface',
    'repolho', 'brocolis', 'brócolis', 'couve', 'espinafre', 'abobora', 'abóbora',
    'chuchu', 'berinjela', 'pimentao', 'pepino', 'beterraba', 'mandioca', 'limao',
    'limão', 'maracuja', 'goiaba', 'coco verde', 'ovo ', 'ovos', 'pera',
  ],
  Carnes: [
    'frango', 'carne', 'bovina', 'suina', 'peixe', 'tilapia', 'salmao', 'salsicha',
    'linguica', 'linguiça', 'ling.', 'presunto', 'apresuntado', 'mortadela', 'salame',
    'bacon', 'calabresa', 'hamburguer', 'carne moida', 'file peito', 'filé',
    'sobrecoxa', 'bisteca', 'costela', 'picanha', 'alcatra', 'patinho', 'acem',
    'fraldinha', 'contrafile', 'lombo', 'pernil', 'seara', 'sadia', 'perdigao',
  ],
  Laticínios: [
    'leite', 'queijo', 'qjo', 'requeijao', 'requeijão', 'req.', 'manteiga', 'margarina',
    'iogurte', 'iog.', 'danone', 'coalhada', 'creme de leite', 'cr.leite', 'mussarela',
    'muss.', 'parmesao', 'ricota', 'catupiry', 'cream cheese', 'cheddar', 'yakult',
    'itambe', 'itambé', 'tirol', 'piracanjuba', 'italac', 'ninho', 'cemil',
  ],
  Bebidas: [
    'refrigerante', 'ref.', 'coca', 'pepsi', 'guarana', 'guaraná', 'fanta', 'sprite',
    'cerveja', 'vinho', 'vodka', 'whisky', 'cachaca', 'suco', 'nectar', 'agua mineral',
    'água mineral', 'agua m.', 'energetico', 'energ.', 'red bull', 'monster', 'isotonico',
    'gatorade', 'cha ', 'chá ', 'h2oh', 'schweppes', 'heineken', 'brahma', 'skol',
  ],
  Padaria: [
    'pao', 'pão', 'bolo', 'torrada', 'brioche', 'croissant', 'sonho', 'rosca',
    'panetone', 'waffle', 'muffin', 'brownie', 'cookie', 'pao de queijo', 'pullman',
    'wickbold', 'bisnaguito', 'torta',
  ],
  Congelados: [
    'congelado', 'congelada', 'sorvete', 'sorv.', 'picole', 'acai', 'açaí', 'polpa',
    'lasanha', 'nuggets', 'tekitos', 'pizza congelada', 'kibon', 'mccain', 'gelo',
  ],
  Matinais: [
    'cereal matinal', 'sucrilhos', 'corn flakes', 'granola', 'aveia', 'mucilon',
    'farinha lactea', 'achocolatado', 'toddy', 'nescau', 'ovomaltine', 'nutella',
    'mel ', 'geleia', 'capuccino', 'cappuccino',
  ],
  Mercearia: [
    'arroz', 'feijao', 'feijão', 'acucar', 'açúcar', 'sal ', 'oleo', 'óleo', 'azeite',
    'macarrao', 'macarrão', 'mac.', 'molho', 'tempero', 'farinha', 'trigo', 'milho',
    'ervilha', 'sardinha', 'atum', 'extrato', 'catchup', 'ketchup', 'mostarda',
    'maionese', 'vinagre', 'conserva', 'azeitona', 'palmito', 'fuba', 'amido',
    'gelatina', 'leite condensado', 'l.cond', 'cafe', 'café', 'caldo', 'knorr',
    'maggi', 'sazon', 'tapioca', 'polvilho', 'fermento', 'miojo', 'nissin', 'pilao',
  ],
};

const SINONIMOS: Record<string, string> = {
  waffer: 'wafer',
  'coca-cola': 'refrigerante',
  'coca cola': 'refrigerante',
  'pepsi-cola': 'refrigerante',
  choc: 'chocolate',
  refri: 'refrigerante',
};

const NORMALIZACAO: Record<string, string> = {
  'red bull': 'Red Bull',
  monster: 'Monster',
  'extra power': 'Extra Power',
  'bisc.lacta bis xtra': 'Bis Xtra',
  'bisc.lacta bis': 'Bis',
  'bisc.bauducco wafer': 'Wafer Bauducco',
  'mac.nissin lamen': 'Nissin Lamen',
  'file peito': 'Filé de Peito de Frango',
  'leite l. vida ninho': 'Leite Ninho',
  'leite uht ninho': 'Leite Ninho',
  'leite uht tirol': 'Leite Tirol',
  'leite uht piracanjuba': 'Leite Piracanjuba',
  'cr.leite italac': 'Creme de Leite Italac',
  'creme leite piracanjuba': 'Creme de Leite Piracanjuba',
  'manteiga itambe': 'Manteiga Itambé',
  'manteiga extra tirol': 'Manteiga Tirol',
  'ref.coca-cola zero': 'Coca-Cola Zero',
  'coca-cola zero': 'Coca-Cola Zero',
  'agua m.mineiro': 'Água Mineral Mineiro',
  'det.liq.minuano': 'Detergente Minuano',
  'amaciante ype': 'Amaciante Ypê',
  'papel hig.personal': 'Papel Higiênico Personal',
  'arroz cristal': 'Arroz Cristal',
  'arroz tio jorge': 'Arroz Tio Jorge',
  'feijao carioca': 'Feijão Carioca',
  'oleo soja liza': 'Óleo de Soja Liza',
  'cafe pilao': 'Café Pilão',
  'pao forma pullman': 'Pão de Forma Pullman',
  'tomate salada': 'Tomate Salada',
  'banana prata': 'Banana Prata',
  'gasolina comum': 'Gasolina Comum',
  'gasolina aditivada': 'Gasolina Aditivada',
  'etanol comum': 'Etanol Comum',
};

export function parseBRNumber(value: string | number | undefined | null): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined) return 0;
  const raw = String(value).replace(/[^\d,.-]/g, '').trim();
  if (!raw) return 0;
  // If string has both '.' and ',', assume Brazilian format 1.234,56
  if (raw.includes('.') && raw.includes(',')) {
    return parseFloat(raw.replace(/\./g, '').replace(',', '.')) || 0;
  }
  if (raw.includes(',')) {
    return parseFloat(raw.replace(',', '.')) || 0;
  }
  return parseFloat(raw) || 0;
}

export function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function calcularTotal(itens: ItemCompra[]): string {
  const sum = itens.reduce((acc, item) => {
    const qtd = parseBRNumber(item.quantidade);
    const val = parseBRNumber(item.valor);
    return acc + qtd * val;
  }, 0);
  return sum.toFixed(2);
}

export function extrairMesAno(dataHora?: string): { mes: number; ano: number } | null {
  if (!dataHora) return null;
  const datePart = dataHora.split(' ')[0];
  const p = datePart.split('/');
  if (p.length !== 3) return null;
  const mes = parseInt(p[1], 10) - 1;
  const ano = parseInt(p[2], 10);
  if (Number.isNaN(mes) || Number.isNaN(ano) || mes < 0 || mes > 11) return null;
  return { mes, ano };
}

export function parseDataBR(dataHora?: string): Date | null {
  if (!dataHora) return null;
  const datePart = dataHora.split(' ')[0];
  const p = datePart.split('/');
  if (p.length !== 3) return null;
  const d = parseInt(p[0], 10);
  const m = parseInt(p[1], 10) - 1;
  const y = parseInt(p[2], 10);
  if (Number.isNaN(d) || Number.isNaN(m) || Number.isNaN(y)) return null;
  return new Date(y, m, d);
}

export function formatarDataExtensoBR(dataHora?: string): string {
  const dt = parseDataBR(dataHora);
  if (!dt) return (dataHora || '').split(' ')[0] || '';
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatarCNPJ(digitos?: string): string | null {
  const nums = String(digitos || '').replace(/\D/g, '');
  if (nums.length !== 14) return null;
  return nums.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

export function extrairCNPJDaChave(chave?: string): string | null {
  const nums = String(chave || '').replace(/\D/g, '');
  if (nums.length !== 44) return null;
  return formatarCNPJ(nums.substring(6, 20));
}

export function pareceEndereco(valor?: string): boolean {
  const s = String(valor || '').trim();
  if (s.length < 15) return false;
  const letras = (s.match(/[a-zA-Z]/g) || []).length;
  return letras >= 5;
}

const SEFAZ_GO_RENDER_NFCE_BASE =
  'https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/render/NFCe?chNFe=';

export function gerarLinkNfce(chave?: string, urlNFCe?: string): string {
  const safeUrl = String(urlNFCe || '').trim();
  if (/^https:\/\/nfeweb\.sefaz\.go\.gov\.br\/nfeweb\/sites\/nfce\/render\/NFCe\?chNFe=\d{44}(?:&.*)?$/i.test(safeUrl)) {
    return safeUrl;
  }
  const fromChave = String(chave || '').replace(/\D/g, '');
  if (fromChave.length === 44) {
    return `${SEFAZ_GO_RENDER_NFCE_BASE}${fromChave}`;
  }
  const fromUrl = safeUrl.match(/[?&]chNFe=(\d{44})/i);
  if (fromUrl) {
    return `${SEFAZ_GO_RENDER_NFCE_BASE}${fromUrl[1]}`;
  }
  return '#';
}

export const gerarLinkDanfe = gerarLinkNfce;

export function normalizarNome(nome: string): string {
  const nomeLimpo = (nome || '')
    .toLowerCase()
    .trim()
    .replace(/\(código:\s*[^)]+\)/gi, '')
    .replace(/cod\.?:?\s*\w+/gi, '')
    .replace(/\d+[,.]\d{2}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [chave, valor] of Object.entries(NORMALIZACAO)) {
    if (nomeLimpo.includes(chave)) return valor;
  }

  let nomeFinal = nomeLimpo
    .replace(/\b(kg|un|und|pct|bdj|emb|frc|cx|cp|tp|lt|gfa|frl|pet|gf|ml|gr|go)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (nomeFinal.length > 0) {
    nomeFinal = nomeFinal.replace(/\b\w/g, (l) => l.toUpperCase());
  }

  return nomeFinal || (nome || '').trim();
}

export function categorizarProduto(
  nome: string,
  categoriasManuais: Record<string, string> = {}
): string {
  const nomeLower = (nome || '').toLowerCase().trim();
  if (categoriasManuais[nomeLower]) {
    return categoriasManuais[nomeLower];
  }

  const nomeLimpo = nomeLower
    .replace(/\(código:\s*[^)]+\)/gi, '')
    .replace(/cod\.?:?\s*\w+/gi, '')
    .replace(/\d+[,.]\d{2}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  let nomeProcessado = nomeLimpo;
  for (const [sinonimo, padrao] of Object.entries(SINONIMOS)) {
    nomeProcessado = nomeProcessado.replace(new RegExp(sinonimo, 'gi'), padrao);
  }

  for (const [categoria, palavras] of Object.entries(CATEGORIAS_KEYWORDS)) {
    for (const palavra of palavras) {
      if (nomeProcessado.includes(palavra.toLowerCase())) {
        return categoria;
      }
    }
  }

  for (const [categoria, palavras] of Object.entries(CATEGORIAS_KEYWORDS)) {
    for (const palavra of palavras) {
      if (nomeLimpo.includes(palavra.toLowerCase())) {
        return categoria;
      }
    }
  }

  return 'Outros';
}

export function getTributoCompra(c: Compra): number {
  if (c.tributosDetalhados?.aproximado) {
    const v = parseBRNumber(c.tributosDetalhados.aproximado);
    if (v > 0) return v;
  }
  const t = parseBRNumber(c.tributos);
  if (t > 0) return t;
  return (c.itens || []).reduce((acc, item) => {
    const aprox = item.tributos?.aproximado;
    return acc + (typeof aprox === 'number' && aprox > 0 ? aprox : 0);
  }, 0);
}

export function resolverCnpjEndereco(compra: Compra): { cnpj: string; endereco: string } {
  const cnpjDaChave = extrairCNPJDaChave(compra.chave);
  const cnpjSalvo = (compra.cnpj || '').trim();
  const enderecoSalvo = (compra.endereco || '').trim();

  if (cnpjDaChave) {
    if (pareceEndereco(enderecoSalvo)) {
      return { cnpj: cnpjDaChave, endereco: enderecoSalvo };
    }
    if (pareceEndereco(cnpjSalvo)) {
      return { cnpj: cnpjDaChave, endereco: cnpjSalvo };
    }
    return { cnpj: cnpjDaChave, endereco: enderecoSalvo };
  }
  if (pareceEndereco(cnpjSalvo) && !pareceEndereco(enderecoSalvo)) {
    return { cnpj: '', endereco: cnpjSalvo };
  }
  return { cnpj: formatarCNPJ(cnpjSalvo) || cnpjSalvo, endereco: enderecoSalvo };
}

export function parseBookmarkletJSON(
  jsonText: string,
  segmento: RealSegmentoId,
  categoriasManuais: Record<string, string> = {}
): Compra {
  let data: { itens?: ItemCompra[]; metadata?: Record<string, unknown> };
  try {
    data = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON inválido. Copie novamente pelo bookmarklet da SEFAZ.');
  }

  if (!data || !Array.isArray(data.itens) || data.itens.length === 0) {
    throw new Error('Estrutura inválida: nenhum item encontrado no JSON.');
  }

  const meta = (data.metadata || {}) as Record<string, unknown>;
  const str = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string).trim() : '');

  let cnpjFinal = str('cnpj');
  let enderecoFinal = str('endereco');

  if (pareceEndereco(cnpjFinal) && !pareceEndereco(enderecoFinal)) {
    const tmp = cnpjFinal;
    cnpjFinal = enderecoFinal;
    enderecoFinal = tmp;
  }

  const urlNFCeRaw = str('urlNFCe');
  const chaveFromUrl = urlNFCeRaw.match(/[?&]chNFe=(\d{44})/i)?.[1] || '';
  const chave = str('chave') || chaveFromUrl;
  const cnpjDaChave = extrairCNPJDaChave(chave);
  if (cnpjDaChave) {
    cnpjFinal = cnpjDaChave;
  } else {
    const fmt = formatarCNPJ(cnpjFinal);
    if (fmt) cnpjFinal = fmt;
  }

  const itens: ItemCompra[] = data.itens.map((item) => ({
    ...item,
    nome: String(item.nome || '').trim(),
    quantidade: String(item.quantidade || '1').trim(),
    valor: String(item.valor || '0,00').trim(),
    categoria: item.categoria || categorizarProduto(String(item.nome || ''), categoriasManuais),
  }));

  const hoje = new Date();
  const dataPadrao = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()} ${String(hoje.getHours()).padStart(2, '0')}:${String(hoje.getMinutes()).padStart(2, '0')}`;

  return {
    id: Date.now() + Math.floor(Math.random() * 10000),
    segmento,
    chave,
    numero: str('numero'),
    dataHora: str('dataHora') || dataPadrao,
    mercado: str('mercado') || str('nomeFantasia') || 'Estabelecimento não informado',
    cnpj: cnpjFinal,
    endereco: enderecoFinal,
    itens,
    total: calcularTotal(itens),
    valorTotalNota: str('valorTotalNota'),
    descontos: str('descontos'),
    valorAPagar: str('valorAPagar'),
    formaPagamento: str('formaPagamento'),
    valorPago: str('valorPago'),
    troco: str('troco'),
    tributos: str('tributos'),
    tributosDetalhados: (meta.tributosDetalhados as Compra['tributosDetalhados']) || null,
    urlQRCode: str('urlQRCode'),
    urlNFCe: gerarLinkNfce(chave, urlNFCeRaw) !== '#' ? gerarLinkNfce(chave, urlNFCeRaw) : '',
    indicadorPagamento: str('indicadorPagamento'),
    tipoIntegracao: str('tipoIntegracao'),
    cnpjCredenciadora: str('cnpjCredenciadora'),
    bandeiraCartao: str('bandeiraCartao'),
    numeroAutorizacao: str('numeroAutorizacao'),
  };
}

export function filtrarComprasPorSegmento(compras: Compra[], segmento: SegmentoId): Compra[] {
  const sorted = [...compras].sort((a, b) => {
    const da = parseDataBR(a.dataHora)?.getTime() || a.id;
    const db = parseDataBR(b.dataHora)?.getTime() || b.id;
    return db - da;
  });
  if (segmento === 'todos') return sorted;
  return sorted.filter((c) => (c.segmento || 'mercado') === segmento);
}

export function filtrarCompras(
  compras: Compra[],
  filtro: FiltroCompras,
  agora: Date = new Date()
): Compra[] {
  let lista = [...compras];
  const busca = filtro.busca.toLowerCase().trim();
  if (busca) {
    lista = lista.filter((c) => {
      const mOk = (c.mercado || '').toLowerCase().includes(busca);
      const iOk = (c.itens || []).some((i) => (i.nome || '').toLowerCase().includes(busca));
      return mOk || iOk;
    });
  }

  if (filtro.periodo !== 'todos') {
    let limite: Date | null = null;
    if (filtro.periodo === 'mes') {
      limite = new Date(agora.getFullYear(), agora.getMonth(), 1);
    } else if (filtro.periodo === '30') {
      limite = new Date(agora.getTime() - 30 * 86400000);
    } else if (filtro.periodo === '90') {
      limite = new Date(agora.getTime() - 90 * 86400000);
    } else if (filtro.periodo === 'ano') {
      limite = new Date(agora.getFullYear() - 1, agora.getMonth(), agora.getDate());
    }
    if (limite) {
      lista = lista.filter((c) => {
        const d = parseDataBR(c.dataHora);
        return d ? d >= limite! : false;
      });
    }
  }

  const getTime = (c: Compra) => parseDataBR(c.dataHora)?.getTime() || 0;

  lista.sort((a, b) => {
    switch (filtro.ordenacao) {
      case 'data-asc':
        return getTime(a) - getTime(b);
      case 'valor-desc':
        return parseBRNumber(b.total) - parseBRNumber(a.total);
      case 'valor-asc':
        return parseBRNumber(a.total) - parseBRNumber(b.total);
      case 'mercado-asc':
        return (a.mercado || '').localeCompare(b.mercado || '');
      case 'mercado-desc':
        return (b.mercado || '').localeCompare(a.mercado || '');
      case 'data-desc':
      default:
        return getTime(b) - getTime(a);
    }
  });

  return lista;
}

export function calcularResumoMes(compras: Compra[], mes: number, ano: number) {
  const doMes = compras.filter((c) => {
    const d = extrairMesAno(c.dataHora);
    return d && d.mes === mes && d.ano === ano;
  });
  const total = doMes.reduce((acc, c) => acc + parseBRNumber(c.total), 0);
  const qtdNotas = doMes.length;
  const media = qtdNotas > 0 ? total / qtdNotas : 0;
  const totalTributos = doMes.reduce((acc, c) => acc + getTributoCompra(c), 0);
  return { total, qtdNotas, media, totalTributos, comprasDoMes: doMes };
}

export function calcularCategoriasMes(
  compras: Compra[],
  mes: number,
  ano: number,
  segmentoAtivo: SegmentoId,
  categoriasManuais: Record<string, string> = {}
): Array<{ key: string; label: string; valor: number; cor: string; isSegmento: boolean }> {
  const doMes = compras.filter((c) => {
    const d = extrairMesAno(c.dataHora);
    return d && d.mes === mes && d.ano === ano;
  });

  if (segmentoAtivo === 'todos') {
    const porSeg: Record<string, number> = {};
    doMes.forEach((c) => {
      const seg = c.segmento || 'mercado';
      porSeg[seg] = (porSeg[seg] || 0) + parseBRNumber(c.total);
    });
    return Object.entries(porSeg)
      .sort((a, b) => b[1] - a[1])
      .map(([segId, valor]) => {
        const meta = SEGMENTOS.find((s) => s.id === segId);
        return {
          key: segId,
          label: meta?.nome || segId,
          valor,
          cor: meta?.cor || '#64748b',
          isSegmento: true,
        };
      });
  }

  const porCat: Record<string, number> = {};
  doMes.forEach((c) => {
    c.itens.forEach((item) => {
      const cat = item.categoria || categorizarProduto(item.nome, categoriasManuais);
      const val = parseBRNumber(item.quantidade) * parseBRNumber(item.valor);
      porCat[cat] = (porCat[cat] || 0) + val;
    });
  });

  return Object.entries(porCat)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, valor]) => ({
      key: cat,
      label: cat,
      valor,
      cor: CORES_CATEGORIA[cat] || '#64748b',
      isSegmento: false,
    }));
}

export function calcularEvolucaoMensal(
  compras: Compra[],
  mesRef: number,
  anoRef: number,
  qtdMeses: number
): Array<{
  label: string;
  mes: number;
  ano: number;
  total: number;
  tributos: number;
  qtdNotas: number;
  ticketMedio: number;
  porSegmento: Record<string, number>;
}> {
  const result = [];
  for (let i = qtdMeses - 1; i >= 0; i--) {
    const d = new Date(anoRef, mesRef - i, 1);
    const mes = d.getMonth();
    const ano = d.getFullYear();
    const label = `${String(mes + 1).padStart(2, '0')}/${String(ano).slice(-2)}`;

    const doMes = compras.filter((c) => {
      const m = extrairMesAno(c.dataHora);
      return m && m.mes === mes && m.ano === ano;
    });

    const total = doMes.reduce((acc, c) => acc + parseBRNumber(c.total), 0);
    const tributos = doMes.reduce((acc, c) => acc + getTributoCompra(c), 0);
    const porSegmento: Record<string, number> = {};
    doMes.forEach((c) => {
      const seg = c.segmento || 'mercado';
      porSegmento[seg] = (porSegmento[seg] || 0) + parseBRNumber(c.total);
    });

    result.push({
      label,
      mes,
      ano,
      total,
      tributos,
      qtdNotas: doMes.length,
      ticketMedio: doMes.length > 0 ? total / doMes.length : 0,
      porSegmento,
    });
  }
  return result;
}

export function calcularAlertasPreco(compras: Compra[]): Array<{
  nome: string;
  ultimo: number;
  media: number;
  variacao: number;
}> {
  const precosPorProd = new Map<string, Array<{ time: number; valor: number }>>();
  compras.forEach((c) => {
    const time = parseDataBR(c.dataHora)?.getTime() || c.id;
    c.itens.forEach((i) => {
      const nome = normalizarNome(i.nome);
      const val = parseBRNumber(i.valor);
      if (val <= 0) return;
      if (!precosPorProd.has(nome)) precosPorProd.set(nome, []);
      precosPorProd.get(nome)!.push({ time, valor: val });
    });
  });

  const alertas: Array<{ nome: string; ultimo: number; media: number; variacao: number }> = [];
  precosPorProd.forEach((entries, nome) => {
    if (entries.length < 2) return;
    entries.sort((a, b) => a.time - b.time);
    const media = entries.reduce((acc, e) => acc + e.valor, 0) / entries.length;
    const ultimo = entries[entries.length - 1].valor;
    const variacao = ((ultimo - media) / media) * 100;
    if (variacao >= 12) {
      alertas.push({ nome, ultimo, media, variacao });
    }
  });

  return alertas.sort((a, b) => b.variacao - a.variacao);
}

export function calcularSugestoesLista(
  compras: Compra[],
  nomesJaNaLista: Set<string>,
  limiares: LimiaresAlerta,
  hoje: Date = new Date()
): SugestaoLista[] {
  const mapa = new Map<string, { freq: number; datas: Date[] }>();

  compras.forEach((c) => {
    const data = parseDataBR(c.dataHora);
    if (!data) return;
    c.itens.forEach((i) => {
      const nome = normalizarNome(i.nome);
      if (!mapa.has(nome)) mapa.set(nome, { freq: 0, datas: [] });
      const entry = mapa.get(nome)!;
      entry.freq++;
      entry.datas.push(data);
    });
  });

  const sugestoes: SugestaoLista[] = [];
  mapa.forEach((dados, nome) => {
    if (nomesJaNaLista.has(nome)) return;
    dados.datas.sort((a, b) => a.getTime() - b.getTime());
    const ultima = dados.datas[dados.datas.length - 1];
    const diasDesdeUltima = Math.max(0, (hoje.getTime() - ultima.getTime()) / 86400000);

    let intervalo: number | null = null;
    if (dados.datas.length >= 2) {
      let soma = 0;
      for (let i = 1; i < dados.datas.length; i++) {
        soma += (dados.datas[i].getTime() - dados.datas[i - 1].getTime()) / 86400000;
      }
      const avg = soma / (dados.datas.length - 1);
      if (avg > 0) intervalo = avg;
    }

    let status: SugestaoLista['status'] | null = null;
    if (intervalo !== null) {
      if (diasDesdeUltima >= intervalo * limiares.emFalta) status = 'em-falta';
      else if (diasDesdeUltima >= intervalo * limiares.quaseAcabando) status = 'quase-acabando';
      else if (diasDesdeUltima >= intervalo * limiares.proximo) status = 'proximo';
    } else if (dados.freq >= 2 && diasDesdeUltima >= 18) {
      status = 'frequente';
    }

    if (status) {
      sugestoes.push({ nome, freq: dados.freq, diasDesdeUltima, intervalo, status });
    }
  });

  const ordem: Record<SugestaoLista['status'], number> = {
    'em-falta': 1,
    'quase-acabando': 2,
    proximo: 3,
    frequente: 4,
  };

  return sugestoes.sort(
    (a, b) => ordem[a.status] - ordem[b.status] || b.diasDesdeUltima - a.diasDesdeUltima
  );
}

export function calcularItensDespensa(
  compras: Compra[],
  comprasDespensa: Record<number, CompraDespensaEntry>,
  listaSuperfluos: string[],
  filtroMeses: number,
  categoriasManuais: Record<string, string> = {},
  agora: Date = new Date()
): ItemDespensaAgregado[] {
  const dataLimite = new Date(agora.getFullYear(), agora.getMonth() - filtroMeses + 1, 1);

  const comprasDesp = compras.filter((c) => comprasDespensa[c.id]?.incluir === true);
  if (comprasDesp.length === 0) return [];

  const isItemIncluido = (purchaseId: number, idx: number) => {
    const excl = comprasDespensa[purchaseId]?.itensExcluidos || [];
    return !excl.includes(idx);
  };

  const mapa = new Map<
    string,
    {
      quantidadeComprada: number;
      ultimaData: string;
      ultimaTime: number;
      categoria: string;
      freqTotal: number;
      datas: Date[];
    }
  >();

  comprasDesp.forEach((c) => {
    const dt = parseDataBR(c.dataHora);
    const dentroPeriodo = dt ? dt >= dataLimite : true;
    const dataStr = c.dataHora ? c.dataHora.split(' ')[0] : '';

    c.itens.forEach((item, idx) => {
      if (!isItemIncluido(c.id, idx)) return;
      const nomeNorm = normalizarNome(item.nome);
      if (listaSuperfluos.includes(nomeNorm)) return;
      const qtd = parseBRNumber(item.quantidade);
      const cat = item.categoria || categorizarProduto(item.nome, categoriasManuais);

      if (dentroPeriodo) {
        if (!mapa.has(nomeNorm)) {
          mapa.set(nomeNorm, {
            quantidadeComprada: 0,
            ultimaData: dataStr,
            ultimaTime: dt?.getTime() || 0,
            categoria: cat,
            freqTotal: 0,
            datas: [],
          });
        }
        const entry = mapa.get(nomeNorm)!;
        entry.quantidadeComprada += qtd;
        if ((dt?.getTime() || 0) >= entry.ultimaTime) {
          entry.ultimaData = dataStr;
          entry.ultimaTime = dt?.getTime() || 0;
        }
      }
    });
  });

  // Frequency across all despensa purchases
  comprasDesp.forEach((c) => {
    const dt = parseDataBR(c.dataHora);
    c.itens.forEach((item, idx) => {
      if (!isItemIncluido(c.id, idx)) return;
      const nomeNorm = normalizarNome(item.nome);
      const entry = mapa.get(nomeNorm);
      if (entry) {
        entry.freqTotal++;
        if (dt) entry.datas.push(dt);
      }
    });
  });

  const result: ItemDespensaAgregado[] = [];
  mapa.forEach((entry, nome) => {
    let intervaloMediana: number | null = null;
    let confiavel = false;
    if (entry.datas.length >= 2) {
      entry.datas.sort((a, b) => a.getTime() - b.getTime());
      const intervalos: number[] = [];
      for (let i = 1; i < entry.datas.length; i++) {
        intervalos.push((entry.datas[i].getTime() - entry.datas[i - 1].getTime()) / 86400000);
      }
      intervalos.sort((a, b) => a - b);
      const meio = Math.floor(intervalos.length / 2);
      intervaloMediana =
        intervalos.length % 2 !== 0
          ? intervalos[meio]
          : (intervalos[meio - 1] + intervalos[meio]) / 2;
      confiavel = entry.datas.length >= 3;
    }

    let dataPrevistaAuto = '';
    if (entry.ultimaTime > 0 && intervaloMediana && intervaloMediana <= 180) {
      const prev = new Date(entry.ultimaTime + intervaloMediana * 86400000);
      dataPrevistaAuto = prev.toISOString().split('T')[0];
    }

    result.push({
      nome,
      categoria: entry.categoria,
      quantidadeComprada: entry.quantidadeComprada,
      ultimaData: entry.ultimaData,
      freqTotal: entry.freqTotal,
      intervaloMediana,
      confiavel,
      dataPrevistaAuto,
    });
  });

  return result.sort(
    (a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome)
  );
}

export function calcularTributosPorEsfera(compras: Compra[]) {
  const d = {
    pis: 0,
    cofins: 0,
    ipi: 0,
    ii: 0,
    icms: 0,
    icmsST: 0,
    fcp: 0,
    iss: 0,
    aproximado: 0,
  };

  let notasDetalhadas = 0;
  compras.forEach((c) => {
    if (!c.tributosDetalhados) return;
    notasDetalhadas++;
    const td = c.tributosDetalhados;
    d.pis += parseBRNumber(td.pis);
    d.cofins += parseBRNumber(td.cofins);
    d.ipi += parseBRNumber(td.ipi);
    d.ii += parseBRNumber(td.ii);
    d.icms += parseBRNumber(td.icms);
    d.icmsST += parseBRNumber(td.icmsST);
    d.fcp += parseBRNumber(td.fcp);
    d.iss += parseBRNumber(td.iss) + parseBRNumber(td.issqn);
    d.aproximado += parseBRNumber(td.aproximado);
  });

  const federal = d.pis + d.cofins + d.ipi + d.ii;
  const estadual = d.icms + d.icmsST + d.fcp;
  const municipal = d.iss;
  const totalEsferas = federal + estadual + municipal;

  return { detalhado: d, federal, estadual, municipal, totalEsferas, notasDetalhadas };
}

export function calcularAliquotaEfetivaMensal(
  compras: Compra[],
  mesRef: number,
  anoRef: number,
  qtdMeses = 6
) {
  const result = [];
  for (let i = qtdMeses - 1; i >= 0; i--) {
    const dt = new Date(anoRef, mesRef - i, 1);
    const mes = dt.getMonth();
    const ano = dt.getFullYear();
    const label = `${String(mes + 1).padStart(2, '0')}/${String(ano).slice(-2)}`;

    let icmsP = 0, icmsB = 0;
    let pisP = 0, pisB = 0;
    let cofP = 0, cofB = 0;

    compras.forEach((c) => {
      const m = extrairMesAno(c.dataHora);
      if (!m || m.mes !== mes || m.ano !== ano) return;
      c.itens.forEach((item) => {
        const t = item.tributos;
        if (!t) return;
        if ((t.icmsAliquota || 0) > 0 && (t.icmsBase || 0) > 0) {
          icmsP += t.icmsAliquota! * t.icmsBase!;
          icmsB += t.icmsBase!;
        }
        if ((t.pisAliquota || 0) > 0 && (t.pisBase || 0) > 0) {
          pisP += t.pisAliquota! * t.pisBase!;
          pisB += t.pisBase!;
        }
        if ((t.cofinsAliquota || 0) > 0 && (t.cofinsBase || 0) > 0) {
          cofP += t.cofinsAliquota! * t.cofinsBase!;
          cofB += t.cofinsBase!;
        }
      });
    });

    result.push({
      label,
      icms: icmsB > 0 ? icmsP / icmsB : null,
      pis: pisB > 0 ? pisP / pisB : null,
      cofins: cofB > 0 ? cofP / cofB : null,
    });
  }
  return result;
}

export function gerarCSV(compras: Compra[]): string {
  const header = [
    'Mercado',
    'Segmento',
    'Data',
    'Nº',
    'Chave',
    'Categoria',
    'Produto',
    'Qtd',
    'Vl.Unit.',
    'Vl.Total',
    'Total Nota',
    'Descontos',
    'Pgto.',
    'Tributos',
  ].join(';');

  const rows: string[] = [header];
  compras.forEach((c) => {
    c.itens.forEach((i) => {
      const q = parseBRNumber(i.quantidade);
      const v = parseBRNumber(i.valor);
      rows.push(
        [
          `"${(c.mercado || '').replace(/"/g, '""')}"`,
          c.segmento || 'mercado',
          c.dataHora || '',
          c.numero || '',
          c.chave || '',
          `"${i.categoria || categorizarProduto(i.nome)}"`,
          `"${(i.nome || '').replace(/"/g, '""')}"`,
          i.quantidade || '',
          i.valor || '',
          (q * v).toFixed(2).replace('.', ','),
          c.valorTotalNota || c.total || '',
          c.descontos || '0,00',
          c.formaPagamento || '',
          c.tributos || '0,00',
        ].join(';')
      );
    });
  });

  return '\uFEFF' + rows.join('\n');
}

export interface OcorrenciaProduto {
  compraId: number;
  data: string;
  dataExtenso: string;
  time: number;
  nome: string;
  nomeNormalizado: string;
  qtd: string;
  valor: number;
  valorPago: number;
  mercado: string;
}

export interface HistoricoProdutoResult {
  ocorrencias: OcorrenciaProduto[];
  precoMedio: number;
  menorPreco: number;
  maiorPreco: number;
  porMercado: Array<{ key: string; label: string; value: number; color: string }>;
  evolucao: Array<{ label: string; valor: number }>;
}

function semAcentos(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buscarHistoricoProduto(
  compras: Compra[],
  termo: string
): HistoricoProdutoResult {
  const q = semAcentos(termo.trim());
  if (!q) {
    return {
      ocorrencias: [],
      precoMedio: 0,
      menorPreco: 0,
      maiorPreco: 0,
      porMercado: [],
      evolucao: [],
    };
  }

  const ocorrencias: OcorrenciaProduto[] = [];
  compras.forEach((c) => {
    const time = parseDataBR(c.dataHora)?.getTime() || c.id;
    const data = c.dataHora.split(' ')[0] || '';
    c.itens.forEach((i) => {
      const norm = normalizarNome(i.nome);
      if (semAcentos(i.nome).includes(q) || semAcentos(norm).includes(q)) {
        const valor = parseBRNumber(i.valor);
        if (valor > 0) {
          const qtdNum = parseBRNumber(i.quantidade) || 1;
          ocorrencias.push({
            compraId: c.id,
            data,
            dataExtenso: formatarDataExtensoBR(c.dataHora),
            time,
            nome: i.nome,
            nomeNormalizado: norm,
            qtd: i.quantidade,
            valor,
            valorPago: valor * qtdNum,
            mercado: c.mercado,
          });
        }
      }
    });
  });

  if (ocorrencias.length === 0) {
    return {
      ocorrencias: [],
      precoMedio: 0,
      menorPreco: 0,
      maiorPreco: 0,
      porMercado: [],
      evolucao: [],
    };
  }

  ocorrencias.sort((a, b) => b.time - a.time);

  const valores = ocorrencias.map((o) => o.valor);
  const precoMedio = valores.reduce((a, b) => a + b, 0) / valores.length;
  const menorPreco = Math.min(...valores);
  const maiorPreco = Math.max(...valores);

  const mercadoMap: Record<string, number[]> = {};
  ocorrencias.forEach((o) => {
    if (!mercadoMap[o.mercado]) mercadoMap[o.mercado] = [];
    mercadoMap[o.mercado].push(o.valor);
  });

  const porMercado = Object.entries(mercadoMap)
    .map(([mercado, vals]) => ({
      key: mercado,
      label: mercado,
      value: vals.reduce((a, b) => a + b, 0) / vals.length,
      color: '#6d28d9',
    }))
    .sort((a, b) => a.value - b.value);

  const evolucao = [...ocorrencias]
    .sort((a, b) => a.time - b.time)
    .map((o) => ({
      label: o.data.slice(0, 5),
      valor: o.valor,
    }));

  return {
    ocorrencias,
    precoMedio,
    menorPreco,
    maiorPreco,
    porMercado,
    evolucao,
  };
}

