import RequireAuth from "@/components/auth/RequireAuth";
import ProfileAside from "@/components/profile/ProfileAside";

/**
 * Account area: persistent left aside on desktop (profile, addresses,
 * previous orders), main content beside it. On mobile the aside lives
 * in the navbar drawer instead.
 */
export default function PrivateLayout({ children }) {
  return (
    <RequireAuth>
      <div className="mx-auto flex max-w-7xl items-start">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-80 shrink-0 overflow-hidden rounded-r-[2rem] sm:top-[72px] sm:h-[calc(100dvh-72px)] lg:block">
          <ProfileAside />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </RequireAuth>
  );
}
