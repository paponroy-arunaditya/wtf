
export default function ErrorText({ children }) {
  if (!children) return null;

  return (
    <p className="text-sm text-red-600 mt-2">
      {children}
    </p>
  );
}
