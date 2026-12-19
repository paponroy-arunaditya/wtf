export default function Card({ children, className = "" }) {
  return (
    <div className={`rounded-3xl border border-ink/10 bg-paper p-5 shadow-[0_10px_30px_-18px_rgba(23,19,16,0.35)] ${className}`}>
      {children}
    </div>
  );
}
