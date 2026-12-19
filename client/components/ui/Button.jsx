"use client";

export default function Button({
  children, onClick, type = "button", disabled = false, loading = false,
  variant = "primary", className = "",
}) {
  const variants = {
    primary: "bg-flame text-white hover:bg-flame-dark shadow-[0_8px_20px_-8px_rgba(240,78,18,0.7)]",
    dark: "bg-ink text-cream hover:bg-coal",
    secondary: "bg-orange-100 text-ink hover:bg-orange-200",
    danger: "bg-red-600 text-white hover:bg-red-700",
    outline: "border-2 border-ink/15 bg-paper hover:border-flame hover:text-flame",
    ghost: "text-ink/70 hover:text-flame",
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}>
      {loading ? "Please wait…" : children}
    </button>
  );
}
