// Owner identity: the single OWNER_EMAIL in server/.env, checked
// server-side on every request. The owner logs in through the regular
// customer email-OTP flow (same page, same session cookie); matching
// OWNER_EMAIL is what grants owner access. Deriving it per request
// (not baking a role into the JWT) means changing OWNER_EMAIL in .env
// immediately moves owner access to the new email and locks out the old.
// Unset OWNER_EMAIL = owner access disabled for everyone (fail closed).
export function getOwnerEmail() {
  const email = (process.env.OWNER_EMAIL || "").trim().toLowerCase();
  return email || null;
}

export function isOwnerEmail(email) {
  const owner = getOwnerEmail();
  return Boolean(owner && email && email.trim().toLowerCase() === owner);
}

/** Customer JSON for API responses, with isOwner for client UI gating. */
export function serializeCustomer(customer) {
  if (!customer) return null;
  const json = customer.toJSON ? customer.toJSON() : { ...customer };
  return { ...json, isOwner: isOwnerEmail(json.email) };
}
