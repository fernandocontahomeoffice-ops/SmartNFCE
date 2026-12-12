import { useEffect } from 'react';
import { CloudDownload, CloudUpload, Loader2, X } from 'lucide-react';
import { DRIVE_BACKUP_FILENAME } from '../utils/googleDrive';

export interface DriveConfirmState {
  mode: 'save' | 'restore';
  hasExistingFile: boolean;
  notasCount: number;
  listaCount: number;
  lastModifiedLabel?: string;
}

interface DriveConfirmModalProps {
  state: DriveConfirmState | null;
  isMobile: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DriveConfirmModal({
  state,
  isMobile,
  busy,
  onConfirm,
  onCancel,
}: DriveConfirmModalProps) {
  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, busy, onCancel]);

  if (!state) return null;

  const isSave = state.mode === 'save';

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-slate-950/55 backdrop-blur-xs ${
        isMobile ? 'items-end justify-center' : 'items-center justify-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={isSave ? 'Confirmar envio de backup ao Google Drive' : 'Confirmar restauração do Google Drive'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        className={`w-full bg-white text-slate-900 shadow-2xl dark:bg-[#161322] dark:text-slate-100 ${
          isMobile
            ? 'max-w-[430px] rounded-t-3xl border-t border-slate-200 dark:border-slate-800'
            : 'max-w-md rounded-2xl border border-slate-200 dark:border-slate-800'
        }`}
      >
        {isMobile && (
          <div className="flex justify-center pt-2.5 pb-1">
            <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
        )}

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {isSave ? (
              <CloudUpload className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            ) : (
              <CloudDownload className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            )}
            <h3 className="text-base font-bold">
              {isSave
                ? state.hasExistingFile
                  ? 'Atualizar backup no Google Drive?'
                  : 'Salvar backup no Google Drive?'
                : 'Restaurar backup do Google Drive?'}
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Cancelar operação no Google Drive"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {isSave ? (
              state.hasExistingFile ? (
                <>
                  O arquivo <strong className="font-mono-num text-slate-900 dark:text-white">{DRIVE_BACKUP_FILENAME}</strong> no
                  seu Google Drive será substituído pelos dados atuais deste dispositivo.
                </>
              ) : (
                <>
                  Será criado o arquivo{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-white">{DRIVE_BACKUP_FILENAME}</strong> no seu
                  Google Drive com todos os seus dados atuais.
                </>
              )
            ) : (
              <>
                Os dados salvos neste dispositivo serão substituídos pelo conteúdo do arquivo{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">{DRIVE_BACKUP_FILENAME}</strong> do seu
                Google Drive.
              </>
            )}
          </p>

          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
            {isSave ? (
              <div className="space-y-1">
                <div>
                  • <strong>{state.notasCount}</strong> nota(s) fiscal(is) NFC-e
                </div>
                <div>
                  • <strong>{state.listaCount}</strong> item(ns) na lista de compras
                </div>
                <div>• Categorias manuais, despensa e preferências de alertas</div>
              </div>
            ) : (
              <div>
                Última atualização no Drive:{' '}
                <strong className="font-mono-num">{state.lastModifiedLabel || 'recente'}</strong>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isSave ? 'Salvando...' : 'Restaurando...'}
                </>
              ) : isSave ? (
                'Confirmar e Salvar'
              ) : (
                'Confirmar e Restaurar'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
