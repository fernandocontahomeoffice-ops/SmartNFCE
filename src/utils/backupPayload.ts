import type {
  Compra,
  CompraDespensaEntry,
  ItemLista,
  LimiaresAlerta,
} from '../types/nfce';

export interface SmartNFCBackupPayload {
  version: 2;
  exportedAt: string;
  compras: Compra[];
  listaCompras?: ItemLista[];
  categoriasManuais?: Record<string, string>;
  comprasDespensa?: Record<number, CompraDespensaEntry>;
  listaSuperfluos?: string[];
  datasPrevistas?: Record<string, string>;
  limiares?: LimiaresAlerta;
}

export function buildBackupPayload(data: {
  compras: Compra[];
  listaCompras: ItemLista[];
  categoriasManuais: Record<string, string>;
  comprasDespensa: Record<number, CompraDespensaEntry>;
  listaSuperfluos: string[];
  datasPrevistas: Record<string, string>;
  limiares: LimiaresAlerta;
}): SmartNFCBackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    compras: data.compras,
    listaCompras: data.listaCompras,
    categoriasManuais: data.categoriasManuais,
    comprasDespensa: data.comprasDespensa,
    listaSuperfluos: data.listaSuperfluos,
    datasPrevistas: data.datasPrevistas,
    limiares: data.limiares,
  };
}

export function parseBackupPayload(raw: unknown): SmartNFCBackupPayload {
  if (Array.isArray(raw)) {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      compras: raw as Compra[],
    };
  }

  if (!raw || typeof raw !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.compras)) {
    throw new Error('Formato de backup inválido: campo "compras" ausente.');
  }

  const payload: SmartNFCBackupPayload = {
    version: 2,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    compras: obj.compras as Compra[],
  };

  if (Array.isArray(obj.listaCompras)) {
    payload.listaCompras = obj.listaCompras as ItemLista[];
  }
  if (obj.categoriasManuais && typeof obj.categoriasManuais === 'object' && !Array.isArray(obj.categoriasManuais)) {
    payload.categoriasManuais = obj.categoriasManuais as Record<string, string>;
  }
  if (obj.comprasDespensa && typeof obj.comprasDespensa === 'object' && !Array.isArray(obj.comprasDespensa)) {
    payload.comprasDespensa = obj.comprasDespensa as Record<number, CompraDespensaEntry>;
  }
  if (Array.isArray(obj.listaSuperfluos)) {
    payload.listaSuperfluos = obj.listaSuperfluos.filter((x): x is string => typeof x === 'string');
  }
  if (obj.datasPrevistas && typeof obj.datasPrevistas === 'object' && !Array.isArray(obj.datasPrevistas)) {
    payload.datasPrevistas = obj.datasPrevistas as Record<string, string>;
  }
  if (obj.limiares && typeof obj.limiares === 'object') {
    const l = obj.limiares as Partial<LimiaresAlerta>;
    if (
      typeof l.emFalta === 'number' &&
      typeof l.quaseAcabando === 'number' &&
      typeof l.proximo === 'number'
    ) {
      payload.limiares = {
        emFalta: l.emFalta,
        quaseAcabando: l.quaseAcabando,
        proximo: l.proximo,
      };
    }
  }

  return payload;
}
