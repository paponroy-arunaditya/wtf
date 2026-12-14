
export default function Input({
  label,
  error,
  className = "",
  ...props
}) {
  return (
    <div className="w-full space-y-1">
      {label && (
        <label className="block text-sm font-medium">
          {label}
        </label>
      )}

      <input
        {...props}
        className={`
          w-full border rounded-lg px-3 py-2
          outline-none focus:ring-2 focus:ring-orange-500
          ${error ? "border-red-500" : "border-gray-300"}
          ${className}
        `}
      />

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
