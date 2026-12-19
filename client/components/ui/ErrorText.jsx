export default function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
      {children}
    </p>
  );
}
