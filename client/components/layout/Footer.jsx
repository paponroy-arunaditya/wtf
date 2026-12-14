
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t mt-12">
      <div className="max-w-6xl mx-auto p-6 flex flex-col sm:flex-row justify-between gap-4 text-sm text-gray-500">

        <p>© 2026 Wow Tasty Food.</p>

        <div className="flex gap-4">
          <Link href="/menu">Menu</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </div>

      </div>
    </footer>
  );
}
