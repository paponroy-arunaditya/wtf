export default function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-10 text-ink/60">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-flame" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
