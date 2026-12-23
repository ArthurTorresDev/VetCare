export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] items-center justify-center px-4 py-16"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-brand-text">
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-brand-border border-t-brand"
          aria-hidden="true"
        />
        Carregando...
      </div>
    </div>
  );
}
