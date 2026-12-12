import { CloudDownload, HardDrive, Loader2, Moon, Receipt, ShieldCheck, Sun } from 'lucide-react';

interface LoginScreenProps {
  darkMode: boolean;
  isLoading: boolean;
  syncStatus?: string;
  errorMessage?: string;
  onToggleDarkMode: () => void;
  onSignInGoogle: () => void;
  onContinueLocal: () => void;
}

export function LoginScreen({
  darkMode,
  isLoading,
  syncStatus,
  errorMessage,
  onToggleDarkMode,
  onSignInGoogle,
  onContinueLocal,
}: LoginScreenProps) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#f8f7fc] px-5 py-8 text-slate-900 dark:bg-[#0d0b14] dark:text-slate-100">
      {/* Subtle theme toggle in top-right */}
      <button
        type="button"
        onClick={onToggleDarkMode}
        aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
        className="fixed top-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#161322] dark:text-slate-300"
      >
        {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>

      <main className="w-full max-w-[400px] rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#161322]">
        {/* Brand */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-md shadow-violet-600/25">
            <Receipt className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            SmartNFC
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Controle suas compras NFC-e com backup seguro no seu próprio Google Drive.
          </p>
        </div>

        {/* Highlights */}
        <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
          <div className="flex items-start gap-2.5">
            <CloudDownload className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
            <span>
              Ao entrar, o aplicativo puxa automaticamente seu último backup salvo no Google Drive.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            <span>
              Privacidade total: o SmartNFC acessa apenas o arquivo de backup criado por ele mesmo.
            </span>
          </div>
        </div>

        {/* Error state */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {errorMessage}
          </div>
        )}

        {/* Official Google Sign-In Material Button */}
        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={onSignInGoogle}
            disabled={isLoading}
            className="gsi-material-button flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-[#747775] bg-white px-4 text-sm font-medium text-[#1f1f1f] shadow-xs transition-all hover:bg-[#f7f8f8] hover:shadow-sm active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#1f2023]"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
                <span>{syncStatus || 'Conectando ao Google...'}</span>
              </>
            ) : (
              <>
                <span className="h-5 w-5 shrink-0" aria-hidden="true">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="block h-5 w-5"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </span>
                <span>Entrar com o Google</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onContinueLocal}
            disabled={isLoading}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200"
          >
            <HardDrive className="h-3.5 w-3.5" />
            Continuar sem login (somente neste dispositivo)
          </button>
        </div>
      </main>
    </div>
  );
}
