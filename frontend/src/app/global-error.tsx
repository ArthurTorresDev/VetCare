'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 px-4 font-sans text-slate-900">
        <main
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">VetCare</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Erro crítico na aplicação</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Não foi possível renderizar a interface no momento. Tente recarregar a página.
          </p>
          {error.digest && (
            <p className="mt-3 font-mono text-xs text-slate-500">
              Código de referência: {error.digest}
            </p>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              Recarregar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
