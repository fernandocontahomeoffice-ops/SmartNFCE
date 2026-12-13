import type {
  Compra,
  CompraDespensaEntry,
  ItemLista,
  LimiaresAlerta,
  SegmentoId,
  ViewMode,
} from '../types/nfce';
import { calcularTotal, categorizarProduto } from './nfceLogic';

const DB_NAME = 'NFCeDB';
const DB_VERSION = 3;
const STORE_COMPRAS = 'compras';
const STORE_LISTA = 'listaCompras';
const STORE_CATEGORIAS = 'categoriasManuais';

let dbInstance: IDBDatabase | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = (e.target as IDBOpenDBRequest).result;
      if (!d.objectStoreNames.contains(STORE_COMPRAS)) {
        d.createObjectStore(STORE_COMPRAS, { keyPath: 'id' });
      }
      if (!d.objectStoreNames.contains(STORE_LISTA)) {
        const store = d.createObjectStore(STORE_LISTA, { keyPath: 'id', autoIncrement: true });
        store.createIndex('nome', 'nome', { unique: false });
      }
      if (!d.objectStoreNames.contains(STORE_CATEGORIAS)) {
        d.createObjectStore(STORE_CATEGORIAS, { keyPath: 'nome' });
      }
    };
    req.onsuccess = (e) => {
      dbInstance = (e.target as IDBOpenDBRequest).result;
      resolve(dbInstance);
    };
    req.onerror = (e) => reject((e.target as IDBOpenDBRequest).error);
  });
}

export async function dbGetCompras(): Promise<Compra[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_COMPRAS, 'readonly');
    const req = tx.objectStore(STORE_COMPRAS).getAll();
    req.onsuccess = () => resolve((req.result || []) as Compra[]);
    req.onerror = () => reject(req.error);
  });
}

export async function dbPutCompra(compra: Compra): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_COMPRAS, 'readwrite');
    tx.objectStore(STORE_COMPRAS).put(compra);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDeleteCompra(id: number): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_COMPRAS, 'readwrite');
    tx.objectStore(STORE_COMPRAS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbClearCompras(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_COMPRAS, 'readwrite');
    tx.objectStore(STORE_COMPRAS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbImportarCompras(
  lista: Partial<Compra>[],
  categoriasManuais: Record<string, string>
): Promise<number> {
  const existentes = await dbGetCompras();
  let adicionadas = 0;

  for (const raw of lista) {
    if (raw.chave && existentes.some((e) => e.chave === raw.chave)) continue;
    const itens = Array.isArray(raw.itens)
      ? raw.itens.map((item) => ({
          ...item,
          nome: item.nome || '',
          quantidade: item.quantidade || '1',
          valor: item.valor || '0,00',
          categoria: item.categoria || categorizarProduto(item.nome || '', categoriasManuais),
        }))
      : [];

    const compra: Compra = {
      id: raw.id || Date.now() + Math.floor(Math.random() * 100000),
      segmento: raw.segmento || 'mercado',
      chave: raw.chave || '',
      numero: raw.numero || '',
      dataHora: raw.dataHora || '',
      mercado: raw.mercado || 'Mercado',
      cnpj: raw.cnpj || '',
      endereco: raw.endereco || '',
      itens,
      total: calcularTotal(itens),
      valorTotalNota: raw.valorTotalNota,
      descontos: raw.descontos,
      valorAPagar: raw.valorAPagar,
      formaPagamento: raw.formaPagamento,
      valorPago: raw.valorPago,
      troco: raw.troco,
      tributos: raw.tributos,
      tributosDetalhados: raw.tributosDetalhados || null,
      urlQRCode: raw.urlQRCode,
      urlNFCe: raw.urlNFCe,
      indicadorPagamento: raw.indicadorPagamento,
      tipoIntegracao: raw.tipoIntegracao,
      cnpjCredenciadora: raw.cnpjCredenciadora,
      bandeiraCartao: raw.bandeiraCartao,
      numeroAutorizacao: raw.numeroAutorizacao,
    };

    await dbPutCompra(compra);
    adicionadas++;
  }
  return adicionadas;
}

export async function dbGetLista(): Promise<ItemLista[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LISTA, 'readonly');
    const req = tx.objectStore(STORE_LISTA).getAll();
    req.onsuccess = () => resolve((req.result || []) as ItemLista[]);
    req.onerror = () => reject(req.error);
  });
}

export async function dbAddItemLista(nome: string, concluido = false): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LISTA, 'readwrite');
    const req = tx.objectStore(STORE_LISTA).add({ nome, concluido });
    req.onsuccess = () => resolve(req.result as number);
    req.onerror = () => reject(req.error);
  });
}

export async function dbUpdateItemLista(item: ItemLista): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LISTA, 'readwrite');
    tx.objectStore(STORE_LISTA).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDeleteItemLista(id: number): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LISTA, 'readwrite');
    tx.objectStore(STORE_LISTA).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbClearListaConcluidos(): Promise<void> {
  const itens = await dbGetLista();
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LISTA, 'readwrite');
    const store = tx.objectStore(STORE_LISTA);
    itens.filter((i) => i.concluido).forEach((i) => store.delete(i.id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbGetCategoriasManuais(): Promise<Record<string, string>> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CATEGORIAS, 'readonly');
    const req = tx.objectStore(STORE_CATEGORIAS).getAll();
    req.onsuccess = () => {
      const map: Record<string, string> = {};
      (req.result || []).forEach((row: { nome: string; categoria: string }) => {
        map[row.nome.toLowerCase().trim()] = row.categoria;
      });
      resolve(map);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function dbSaveCategoriaManual(nome: string, categoria: string): Promise<void> {
  const db = await openDB();
  const key = nome.toLowerCase().trim();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CATEGORIAS, 'readwrite');
    tx.objectStore(STORE_CATEGORIAS).put({ nome: key, categoria });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbRestoreFullBackup(backup: {
  compras: Compra[];
  listaCompras?: ItemLista[];
  categoriasManuais?: Record<string, string>;
}): Promise<void> {
  const db = await openDB();
  const catMap = backup.categoriasManuais || {};

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_COMPRAS, STORE_LISTA, STORE_CATEGORIAS], 'readwrite');
    const comprasStore = tx.objectStore(STORE_COMPRAS);
    const listaStore = tx.objectStore(STORE_LISTA);
    const catsStore = tx.objectStore(STORE_CATEGORIAS);

    comprasStore.clear();
    backup.compras.forEach((raw, idx) => {
      const itens = Array.isArray(raw.itens)
        ? raw.itens.map((item) => ({
            ...item,
            nome: item.nome || '',
            quantidade: item.quantidade || '1',
            valor: item.valor || '0,00',
            categoria: item.categoria || categorizarProduto(item.nome || '', catMap),
          }))
        : [];
      comprasStore.put({
        ...raw,
        id: raw.id || Date.now() + idx,
        segmento: raw.segmento || 'mercado',
        itens,
        total: raw.total || calcularTotal(itens),
      });
    });

    if (Array.isArray(backup.listaCompras)) {
      listaStore.clear();
      backup.listaCompras.forEach((item) => {
        if (item && typeof item.nome === 'string' && item.nome.trim()) {
          listaStore.put({
            ...(typeof item.id === 'number' ? { id: item.id } : {}),
            nome: item.nome.trim(),
            concluido: Boolean(item.concluido),
          });
        }
      });
    }

    if (backup.categoriasManuais) {
      catsStore.clear();
      Object.entries(backup.categoriasManuais).forEach(([nome, categoria]) => {
        if (nome && categoria) {
          catsStore.put({ nome: nome.toLowerCase().trim(), categoria });
        }
      });
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// LocalStorage preferences
const KEYS = {
  viewMode: 'smartnfc_viewMode',
  darkMode: 'smartnfc_darkMode',
  segmento: 'smartnfc_segmentoAtivo',
  despensa: 'smartnfc_comprasDespensa',
  quantidades: 'smartnfc_quantidadesDespensa',
  superfluos: 'smartnfc_listaSuperfluos',
  datasPrevistas: 'smartnfc_datasPrevistasDespensa',
  limiares: 'smartnfc_limiaresAlerta',
  seeded: 'smartnfc_seeded_v1',
  sessionUnlocked: 'smartnfc_sessionUnlocked',
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const prefs = {
  getViewMode(): ViewMode {
    const saved = localStorage.getItem(KEYS.viewMode);
    if (saved === 'mobile' || saved === 'desktop') return saved;
    if (typeof window !== 'undefined' && window.innerWidth < 640) return 'mobile';
    return 'desktop';
  },
  setViewMode(mode: ViewMode) {
    localStorage.setItem(KEYS.viewMode, mode);
  },
  getDarkMode(): boolean {
    return localStorage.getItem(KEYS.darkMode) === 'true';
  },
  setDarkMode(dark: boolean) {
    localStorage.setItem(KEYS.darkMode, dark ? 'true' : 'false');
  },
  getSegmento(): SegmentoId {
    return (localStorage.getItem(KEYS.segmento) as SegmentoId) || 'todos';
  },
  setSegmento(seg: SegmentoId) {
    localStorage.setItem(KEYS.segmento, seg);
  },
  getComprasDespensa(): Record<number, CompraDespensaEntry> {
    return readJSON<Record<number, CompraDespensaEntry>>(KEYS.despensa, {});
  },
  setComprasDespensa(data: Record<number, CompraDespensaEntry>) {
    localStorage.setItem(KEYS.despensa, JSON.stringify(data));
  },
  getQuantidadesDespensa(): Record<string, number> {
    return readJSON<Record<string, number>>(KEYS.quantidades, {});
  },
  setQuantidadesDespensa(data: Record<string, number>) {
    localStorage.setItem(KEYS.quantidades, JSON.stringify(data));
  },
  getSuperfluos(): string[] {
    return readJSON<string[]>(KEYS.superfluos, []);
  },
  setSuperfluos(data: string[]) {
    localStorage.setItem(KEYS.superfluos, JSON.stringify(data));
  },
  getDatasPrevistas(): Record<string, string> {
    return readJSON<Record<string, string>>(KEYS.datasPrevistas, {});
  },
  setDatasPrevistas(data: Record<string, string>) {
    localStorage.setItem(KEYS.datasPrevistas, JSON.stringify(data));
  },
  getLimiares(): LimiaresAlerta {
    return readJSON<LimiaresAlerta>(KEYS.limiares, {
      emFalta: 1.2,
      quaseAcabando: 1.0,
      proximo: 0.8,
    });
  },
  setLimiares(data: LimiaresAlerta) {
    localStorage.setItem(KEYS.limiares, JSON.stringify(data));
  },
  isSeeded(): boolean {
    return localStorage.getItem(KEYS.seeded) === 'true';
  },
  markSeeded() {
    localStorage.setItem(KEYS.seeded, 'true');
  },
  getSessionUnlocked(): boolean {
    return localStorage.getItem(KEYS.sessionUnlocked) === 'true';
  },
  setSessionUnlocked(unlocked: boolean) {
    if (unlocked) {
      localStorage.setItem(KEYS.sessionUnlocked, 'true');
    } else {
      localStorage.removeItem(KEYS.sessionUnlocked);
    }
  },
};
