import { useEffect, useState } from 'react';
import { ClipboardPaste, Copy, ExternalLink, FileJson, Sparkles, X } from 'lucide-react';
import type { RealSegmentoId } from '../types/nfce';
import { SEGMENTOS } from '../utils/nfceLogic';
import { EXEMPLO_JSON_BOOKMARKLET, SEFAZ_BOOKMARKLET } from '../data/seedData';

interface PasteNoteModalProps {
  isOpen: boolean;
  isMobile: boolean;
  initialText?: string;
  onClose: () => void;
  onImportBookmarklet: (jsonText: string, segmento: RealSegmentoId) => Promise<void>;
  onCopySuccess: (msg: string) => void;
}

export function PasteNoteModal({
  isOpen,
  isMobile,
  initialText = '',
  onClose,
  onImportBookmarklet,
  onCopySuccess,
}: PasteNoteModalProps) {
  const [jsonText, setJsonText] = useState(initialText);
  const [segmento, setSegmento] = useState<RealSegmentoId>('mercado');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Sync initialText when modal opens with pasted text
  if (!isOpen) return null;

  const activeText = jsonText || initialText;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = activeText.trim();
    if (!payload) {
      setError('Cole o JSON copiado pelo bookmarklet da SEFAZ antes de importar.');
      return;
    }
    setSubmitting(true);
    try {
      await onImportBookmarklet(payload, segmento);
      setJsonText('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar JSON.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(SEFAZ_BOOKMARKLET);
      onCopySuccess('Bookmarklet SEFAZ copiado! Salve como favorito no navegador.');
    } catch {
      onCopySuccess('Selecione o bookmarklet na aba Admin para copiar.');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-slate-950/55 backdrop-blur-xs ${
        isMobile ? 'items-end justify-center' : 'items-center justify-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Importar nota fiscal NFC-e"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex max-h-[90dvh] w-full flex-col bg-white text-slate-900 shadow-2xl dark:bg-[#161322] dark:text-slate-100 ${
          isMobile
            ? 'max-w-[430px] rounded-t-3xl border-t border-slate-200 dark:border-slate-800'
            : 'max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800'
        }`}
      >
        {isMobile && (
          <div className="flex justify-center pt-2.5 pb-1">
            <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
        )}

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h3 className="text-base font-bold">Importar Nota NFC-e</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar importação de nota"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              1. Escolha o segmento da compra
            </span>
            <div className="grid grid-cols-3 gap-2">
              {SEGMENTOS.map((seg) => {
                const active = segmento === seg.id;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setSegmento(seg.id as RealSegmentoId)}
                    className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-all ${
                      active
                        ? 'border-transparent text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                    style={active ? { backgroundColor: seg.cor } : undefined}
                  >
                    {seg.nome}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="paste-nfce-json"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                2. Cole o JSON da nota (Bookmarklet SEFAZ)
              </label>
              <button
                type="button"
                onClick={() => {
                  setJsonText(EXEMPLO_JSON_BOOKMARKLET);
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline dark:text-violet-300"
              >
                <Sparkles className="h-3.5 w-3.5" /> Preencher exemplo
              </button>
            </div>
            <textarea
              id="paste-nfce-json"
              value={activeText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setError('');
              }}
              placeholder='{"itens": [...], "metadata": {...}}'
              rows={isMobile ? 5 : 6}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono-num text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70">
            <span className="text-slate-600 dark:text-slate-400">
              Precisa extrair da SEFAZ Goiás?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyBookmarklet}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar Bookmarklet
              </button>
              <a
                href="https://www.sefaz.go.gov.br/nfce/consulta"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-medium text-violet-700 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300"
              >
                <ExternalLink className="h-3.5 w-3.5" /> SEFAZ
              </a>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:opacity-60"
          >
            <FileJson className="h-4 w-4" />
            {submitting ? 'Importando nota...' : 'Registrar Nota Fiscal'}
          </button>
        </form>
      </div>
    </div>
  );
}
