import OrdersPage from "./OrdersPage";

// Auth-gated (RequireAuth renders a spinner until the session resolves),
// so this segment can't produce an instant shell — opt out of validation.
export const instant = false;

export default function Page() {
  return <OrdersPage />;
}
