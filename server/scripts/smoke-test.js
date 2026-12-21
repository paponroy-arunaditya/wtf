// Smoke test: boots the real Express app (routes, validators, controllers,
// JWT auth, Mongoose document validation) with the database layer stubbed
// in memory, so it needs no MongoDB or external services. It verifies API
// shapes and business logic, not Mongo persistence/indexes — run the app
// against a real MONGO_URI for that.
process.env.JWT_SECRET = "smoke-test-secret-at-least-32-characters-long";
process.env.CORS_ORIGINS = "http://localhost:3000";
process.env.MAIL_TRANSPORT = "json"; // capture OTP mail in-memory
delete process.env.TRUST_PROXY;
delete process.env.GOOGLE_CLIENT_ID;
// Shop pin for delivery-fee maths (Esplanade, Kolkata placeholder).
process.env.SHOP_LAT = "22.5726";
process.env.SHOP_LNG = "88.3639";

import assert from "node:assert";
import mongoose from "mongoose";

const { default: app } = await import("../src/app.js");
const { default: Customer } = await import("../src/models/Customer.js");
const { default: MenuItem } = await import("../src/models/MenuItem.js");
const { default: Order } = await import("../src/models/Order.js");
const { menuData } = await import("../src/data/menu.data.js");
const { signCustomerToken } = await import("../src/services/token.service.js");
const { isOpenAt, assertOpen } = await import("../src/utils/businessHours.js");
const { calculateBill, deliveryFeeForDistance, getShopLocation, haversineKm } =
  await import("../src/utils/pricing.js");
const { default: Otp } = await import("../src/models/Otp.js");
const { capturedMail } = await import("../src/services/mail.service.js");
const { getJwtSecret } = await import("../src/config/env.js");

// ---- In-memory stubs -------------------------------------------------------
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const menuDocs = menuData.map(
  (item, i) => new MenuItem({ ...item, slug: slugify(item.name), sortOrder: i })
);
for (const doc of menuDocs) await doc.validate();

const query = (value) => ({
  sort: () => query(value),
  skip: (n) => query(Array.isArray(value) ? value.slice(n) : value),
  limit: (n) => query(Array.isArray(value) ? value.slice(0, n) : value),
  lean: async () => value,
  then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
});
MenuItem.find = () => query(menuDocs);

const customer = new Customer({
  email: "amit@example.com",
  firstName: "Amit",
  lastName: "Kumar",
  whatsappNumber: "+919876543210",
  ageVerified: true,
  emailVerified: true,
});
await customer.validate();
customer.save = async function () {
  await this.validate();
  return this;
};
const customersByEmail = new Map([[customer.email, customer]]);
const customersById = new Map([[customer._id.toString(), customer]]);
const registerCustomer = (c) => {
  c.save = async function () { await this.validate(); return this; };
  customersByEmail.set(c.email, c);
  customersById.set(c._id.toString(), c);
  return c;
};
Customer.findById = async (id) => customersById.get(String(id)) || null;
Customer.findOne = async (filter) => {
  const c = customersByEmail.get(filter.email);
  if (!c) return null;
  if (filter.emailVerified !== undefined && c.emailVerified !== filter.emailVerified) return null;
  return c;
};
Customer.create = async (obj) => {
  const c = new Customer(obj);
  await c.validate();
  return registerCustomer(c);
};

// In-memory OTP store supporting the atomic $inc attempt bump.
const otpStore = new Map();
const otpKey = (email, purpose) => `${email}|${purpose}`;
Otp.findOne = async ({ email, purpose }) => otpStore.get(otpKey(email, purpose)) || null;
Otp.findOneAndUpdate = async (filter, update, options = {}) => {
  if (update.$inc) {
    const doc = [...otpStore.values()].find((d) => String(d._id) === String(filter._id));
    if (!doc || !(doc.attempts < filter.attempts.$lt)) return null;
    doc.attempts += update.$inc.attempts;
    return doc;
  }
  const key = otpKey(filter.email, filter.purpose);
  let doc = otpStore.get(key);
  if (!doc) {
    if (!options.upsert) return null;
    doc = new Otp({ email: filter.email, purpose: filter.purpose, codeHash: "x", expiresAt: new Date() });
    otpStore.set(key, doc);
  }
  Object.assign(doc, update);
  return doc;
};
Otp.deleteOne = async ({ _id }) => {
  for (const [k, d] of otpStore) if (String(d._id) === String(_id)) otpStore.delete(k);
  return { deletedCount: 1 };
};
const lastOtpFor = (email, purpose) =>
  [...capturedMail].reverse().find((m) => m.to === email && m.purpose === purpose)?.code;

let savedOrder = null;
Order.create = async (obj) => {
  savedOrder = new Order(obj);
  await savedOrder.validate();
  return savedOrder;
};
Order.find = () => query(savedOrder ? [savedOrder.toObject()] : []);
Order.findOne = () => query(savedOrder ? savedOrder.toObject() : null);
Order.findOneAndUpdate = async (filter, update) => {
  if (!savedOrder || savedOrder.status !== filter.status) return null;
  savedOrder.status = update.$set.status;
  savedOrder.statusHistory.push(update.$push.statusHistory);
  return savedOrder;
};
Order.exists = async () => Boolean(savedOrder);
Order.countDocuments = async () => (savedOrder ? 1 : 0);
// ---------------------------------------------------------------------------

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
const call = async (method, path, { token, body, headers = {}, raw = false } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(raw ? {} : { "X-Requested-With": "XMLHttpRequest" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json(), headers: res.headers };
};

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};

try {
  console.log("Business hours + pricing (unit)");
  check("11:00 IST open, 21:59 open, 22:00 closed, 10:59 closed", () => {
    assert.equal(isOpenAt(new Date("2026-12-19T05:30:00Z")), true);
    assert.equal(isOpenAt(new Date("2026-12-19T16:29:00Z")), true);
    assert.equal(isOpenAt(new Date("2026-12-19T16:30:00Z")), false);
    assert.equal(isOpenAt(new Date("2026-12-19T05:29:00Z")), false);
    assert.throws(() => assertOpen(new Date("2026-12-19T20:00:00Z")), /closed/);
  });
  check("delivery fee: free ≤1.5 km, ₹16/km beyond (3 km → ₹48)", () => {
    assert.equal(deliveryFeeForDistance(0), 0);
    assert.equal(deliveryFeeForDistance(1.5), 0);
    assert.equal(deliveryFeeForDistance(3), 48);
    assert.equal(deliveryFeeForDistance(null), null);
    assert.deepEqual(calculateBill(150, 1), {
      distanceKm: 1, deliveryFee: 0, discount: 0, total: 150,
    });
    assert.deepEqual(calculateBill(150, 3), {
      distanceKm: 3, deliveryFee: 48, discount: 0, total: 198,
    });
    // ~1 km north of the shop, and Salt Lake Sector V (~5.69 km → ₹91)
    const shop = getShopLocation();
    assert.ok(Math.abs(haversineKm(shop, { lat: 22.5816, lng: 88.3639 }) - 1) < 0.01);
    assert.equal(
      deliveryFeeForDistance(haversineKm(shop, { lat: 22.5867, lng: 88.4172 })), 91);
  });

  console.log("API smoke (DB stubbed in memory)");
  const health = await call("GET", "/health");
  check("GET /health", () => assert.equal(health.status, 200));

  const config = await call("GET", "/config");
  check("GET /config: shop pin, delivery rules, COD only", () => {
    assert.equal(config.status, 200);
    assert.equal(config.data.shop.lat, 22.5726);
    assert.equal(config.data.delivery.freeRadiusKm, 1.5);
    assert.equal(config.data.delivery.perKmRate, 16);
    assert.deepEqual(config.data.payment.methods, ["cod"]);
  });

  check("security headers present, no X-Powered-By, trust proxy off by default", () => {
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");
    assert.match(health.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
    assert.equal(health.headers.get("x-powered-by"), null);
    assert.ok(!app.get("trust proxy"));
  });
  const evilCors = await call("GET", "/menu", { headers: { Origin: "https://evil.example" } });
  check("CORS evil origin gets clean 403", () => assert.equal(evilCors.status, 403));
  check("weak/placeholder JWT_SECRET is rejected", () => {
    const prev = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "change-me-to-a-long-random-string";
    assert.throws(() => getJwtSecret(), /JWT_SECRET/);
    process.env.JWT_SECRET = prev;
  });
  const googleOff = await call("POST", "/auth/customer/google", {
    body: { credential: "not-a-real-credential" },
  });
  check("Google auth fails closed when unconfigured (503)", () =>
    assert.equal(googleOff.status, 503));

  console.log("Auth security (signup pending profile, enumeration)");
  const victimSignup = await call("POST", "/auth/customer/signup", {
    body: {
      email: "victim@example.com", firstName: "Victim", lastName: "Real",
      whatsappNumber: "+919111111111", ageVerified: true,
    },
  });
  const attackerSignup = await call("POST", "/auth/customer/signup", {
    body: {
      email: "victim@example.com", firstName: "Attacker", lastName: "Fake",
      whatsappNumber: "+919222222222", ageVerified: true,
    },
  });
  const verifiedSignup = await call("POST", "/auth/customer/signup", {
    body: {
      email: "amit@example.com", firstName: "Amit", lastName: "Kumar",
      whatsappNumber: "+919876543210", ageVerified: true,
    },
  });
  check("signup responses are generic (no enumeration)", () => {
    assert.equal(victimSignup.status, 200);
    assert.equal(attackerSignup.status, 200);
    assert.equal(verifiedSignup.status, 200);
    assert.equal(victimSignup.data.message, verifiedSignup.data.message);
  });
  const victimOtp = lastOtpFor("victim@example.com", "signup");
  const victimVerify = await call("POST", "/auth/customer/verify-otp", {
    body: { email: "victim@example.com", otp: victimOtp, purpose: "signup" },
  });
  check("signup profile applied only after OTP; attacker overwrite blocked", () => {
    assert.equal(victimVerify.status, 200, JSON.stringify(victimVerify.data));
    assert.equal(victimVerify.data.customer.firstName, "Victim");
    assert.equal(victimVerify.data.customer.whatsappNumber, "+919111111111");
    assert.equal(victimVerify.data.customer.tokenVersion, undefined);
  });
  const loginUnknown = await call("POST", "/auth/customer/login", {
    body: { email: "nobody@example.com" },
  });
  const loginKnown = await call("POST", "/auth/customer/login", {
    body: { email: "amit@example.com" },
  });
  const loginKnownAgain = await call("POST", "/auth/customer/login", {
    body: { email: "amit@example.com" },
  });
  check("login responses generic incl. OTP cooldown (no enumeration)", () => {
    assert.equal(loginUnknown.status, 200);
    assert.equal(loginKnown.status, 200);
    assert.equal(loginKnownAgain.status, 200);
    assert.equal(loginUnknown.data.message, loginKnownAgain.data.message);
  });

  const menu = await call("GET", "/menu");
  const items = menu.data.categories.flatMap((c) => c.items);
  check("GET /menu: 6 categories, 19 items, veg/bestseller tags", () => {
    assert.equal(menu.data.categories.length, 6);
    assert.equal(items.length, 19);
    assert.ok(items.every((i) => typeof i.isVeg === "boolean"));
    assert.ok(items.some((i) => i.isBestseller));
    assert.equal(items.find((i) => i.name === "Steam Momo").variants[0].price, 50);
  });

  const token = signCustomerToken(customer);
  const me = await call("GET", "/auth/customer/me", { token });
  check("GET /auth/customer/me with JWT", () => {
    assert.equal(me.status, 200);
    assert.equal(me.data.customer.profileComplete, true);
  });

  const addr = await call("POST", "/profile/addresses", {
    token,
    body: {
      label: "Hostel",
      house: "Room 12",
      line1: "College Street",
      area: "College Street",
      landmark: "Near College More",
      pincode: "700073",
      lat: 22.5816, // ~1 km from the shop -> free delivery
      lng: 88.3639,
    },
  });
  check("POST /profile/addresses stores map fields, becomes default", () => {
    assert.equal(addr.status, 201, JSON.stringify(addr.data));
    const a = addr.data.addresses[0];
    assert.equal(a.lat, 22.5816);
    assert.equal(a.pincode, "700073");
    assert.equal(a.house, "Room 12");
    assert.equal(a.isDefault, true);
  });
  const addressId = addr.data.addresses[0]._id;

  const farAddr = await call("POST", "/profile/addresses", {
    token,
    body: {
      label: "Office",
      line1: "Salt Lake, Sector V",
      area: "Salt Lake",
      pincode: "700091",
      lat: 22.5867, // ~5.69 km from the shop -> ₹91 delivery
      lng: 88.4172,
    },
  });
  const farAddressId = farAddr.data.addresses.find((a) => a.area === "Salt Lake")._id;

  const noPinAddr = await call("POST", "/profile/addresses", {
    token,
    body: { label: "Home", line1: "No pin street, Kolkata", area: "Kolkata" },
  });
  const noPinAddressId = noPinAddr.data.addresses.find(
    (a) => a.line1 === "No pin street, Kolkata"
  )._id;

  let spareAddressId = null;
  for (const label of ["Other", "Home"]) {
    const r = await call("POST", "/profile/addresses", {
      token,
      body: { label, line1: "Some street, Kolkata", area: "Kolkata" },
    });
    spareAddressId = r.data.addresses[r.data.addresses.length - 1]._id;
  }
  const sixth = await call("POST", "/profile/addresses", {
    token,
    body: { label: "Home", line1: "One address too many" },
  });
  check("6th address rejected (limit 5)", () => assert.equal(sixth.status, 400));

  const steamMomo = items.find((i) => i.name === "Steam Momo");
  const coldCoffee = items.find((i) => i.name === "Cold Coffee");
  const orderBody = {
    items: [
      { itemId: steamMomo._id, variantId: steamMomo.variants[0]._id, qty: 2 },
      { itemId: coldCoffee._id, variantId: coldCoffee.variants[0]._id, qty: 1 },
    ],
    addressId,
    paymentMethod: "cod",
    note: "Extra chutney",
  };

  console.log("Order abuse caps + CSRF");
  const csrf = await call("POST", "/orders", { token, body: orderBody, raw: true });
  check("mutation without X-Requested-With is 403 (CSRF)", () =>
    assert.equal(csrf.status, 403));
  const dupLines = await call("POST", "/orders", {
    token,
    body: {
      addressId,
      items: [
        { itemId: steamMomo._id, variantId: steamMomo.variants[0]._id, qty: 15 },
        { itemId: steamMomo._id, variantId: steamMomo.variants[0]._id, qty: 15 },
      ],
    },
  });
  check("duplicate lines merged then qty-capped (30 > 20 rejected)", () =>
    assert.equal(dupLines.status, 400));
  const tooManyUnits = await call("POST", "/orders", {
    token,
    body: {
      addressId,
      items: [
        { itemId: steamMomo._id, variantId: steamMomo.variants[0]._id, qty: 20 },
        { itemId: coldCoffee._id, variantId: coldCoffee.variants[0]._id, qty: 20 },
        { itemId: items.find((i) => i.name === "Egg Roll")._id,
          variantId: items.find((i) => i.name === "Egg Roll").variants[0]._id, qty: 11 },
      ],
    },
  });
  check("total units cap (51 > 50 rejected)", () => assert.equal(tooManyUnits.status, 400));
  const fried = items.find((i) => i.name === "Fried Chicken (5 pcs)");
  const tooValuable = await call("POST", "/orders", {
    token,
    body: {
      addressId,
      items: [
        { itemId: fried._id, variantId: fried.variants[0]._id, qty: 20 },
        { itemId: steamMomo._id, variantId: steamMomo.variants[0]._id, qty: 1 },
      ],
    },
  });
  check("order value cap (₹2,050 > ₹2,000 rejected)", () =>
    assert.equal(tooValuable.status, 400));
  await call("PATCH", `/profile/addresses/${spareAddressId}`, {
    token, body: { lat: 28.6139, lng: 77.209 }, // Delhi pin
  });
  const tooFar = await call("POST", "/orders", {
    token, body: { ...orderBody, addressId: spareAddressId },
  });
  check("delivery radius cap (Delhi pin rejected)", () => {
    assert.equal(tooFar.status, 400);
    assert.match(tooFar.data.message, /within 15 km/);
  });

  if (isOpenAt()) {
    const upi = await call("POST", "/orders", {
      token,
      body: { ...orderBody, paymentMethod: "upi" },
    });
    check("POST /orders with UPI is rejected (COD only)", () =>
      assert.equal(upi.status, 400));

    const noPin = await call("POST", "/orders", {
      token,
      body: { ...orderBody, addressId: noPinAddressId },
    });
    check("POST /orders without a map pin is rejected with guidance", () => {
      assert.equal(noPin.status, 400);
      assert.match(noPin.data.message, /map pin/);
    });

    const created = await call("POST", "/orders", { token, body: orderBody });
    check("POST /orders ~1 km away: subtotal 150, FREE delivery, COD pay_later", () => {
      assert.equal(created.status, 201, JSON.stringify(created.data));
      const o = created.data.order;
      assert.equal(o.subtotal, 150);
      assert.equal(o.deliveryFee, 0);
      assert.ok(Math.abs(o.distanceKm - 1) < 0.01, `distanceKm=${o.distanceKm}`);
      assert.equal(o.discount, 0);
      assert.equal(o.total, 150);
      assert.equal(o.paymentMethod, "cod");
      assert.equal(o.paymentStatus, "pay_later");
      assert.equal(o.address.area, "College Street");
      assert.equal(o.address.lat, 22.5816);
      assert.equal(o.status, "pending");
    });
    const orderId = created.data.order._id;

    const list = await call("GET", "/orders", { token });
    check("GET /orders lists it as ongoing", () => assert.equal(list.data.ongoing.length, 1));

    const reorder = await call("POST", `/orders/${orderId}/reorder`, { token });
    check("POST /orders/:id/reorder returns cart at current prices", () => {
      assert.equal(reorder.data.cart.length, 2);
      assert.equal(reorder.data.subtotal, 150);
    });

    const cancelled = await call("PATCH", `/orders/${orderId}/cancel`, { token });
    check("PATCH cancel while pending works", () =>
      assert.equal(cancelled.data.order.status, "cancelled"));
    const cancelAgain = await call("PATCH", `/orders/${orderId}/cancel`, { token });
    check("cancelling again is rejected", () => assert.equal(cancelAgain.status, 400));

    const far = await call("POST", "/orders", {
      token,
      body: { ...orderBody, addressId: farAddressId },
    });
    check("Salt Lake order ~5.69 km: delivery ₹91 (₹16/km), total 241", () => {
      assert.equal(far.status, 201, JSON.stringify(far.data));
      assert.ok(Math.abs(far.data.order.distanceKm - 5.69) < 0.01);
      assert.equal(far.data.order.deliveryFee, 91);
      assert.equal(far.data.order.total, 241);
      assert.equal(far.data.order.paymentMethod, "cod");
      assert.equal(far.data.order.paymentStatus, "pay_later");
    });
  } else {
    const created = await call("POST", "/orders", { token, body: orderBody });
    check("POST /orders blocked outside business hours", () => {
      assert.equal(created.status, 400);
      assert.match(created.data.message, /closed/);
    });
    console.log("  (outside 11–22 IST: order-flow checks replaced by the closed check)");
  }

  const spamStatuses = [];
  for (let i = 0; i < 6; i += 1) {
    const r = await call("POST", "/orders", { token, body: orderBody });
    spamStatuses.push(r.status);
  }
  check("order creation rate limit kicks in (429)", () =>
    assert.ok(spamStatuses.includes(429), `statuses=${spamStatuses}`));

  const page = await call("GET", "/orders?limit=1&offset=0", { token });
  check("GET /orders paginated with backward-compatible fields", () => {
    assert.equal(page.status, 200);
    assert.ok(page.data.ongoing.length + page.data.past.length <= 1);
    assert.equal(page.data.pagination.limit, 1);
    assert.equal(typeof page.data.pagination.total, "number");
  });

  console.log("WhatsApp change verification + session revocation");
  const waChange = await call("PATCH", "/profile/whatsapp", {
    token, body: { whatsappNumber: "+919333333333", altWhatsappNumber: null },
  });
  check("WhatsApp change requires email OTP, number unchanged until verified", () => {
    assert.equal(waChange.status, 200, JSON.stringify(waChange.data));
    assert.equal(waChange.data.verificationRequired, true);
    assert.equal(customer.whatsappNumber, "+919876543210");
  });
  await new Promise((r) => setTimeout(r, 50)); // OTP mail is fire-and-forget
  const waOtp = lastOtpFor("amit@example.com", "whatsapp_change");
  const waVerify = await call("POST", "/profile/whatsapp/verify", {
    token, body: { otp: waOtp },
  });
  check("WhatsApp change applies after OTP proof", () => {
    assert.equal(waVerify.status, 200, JSON.stringify(waVerify.data));
    assert.equal(customer.whatsappNumber, "+919333333333");
  });

  const logout = await call("POST", "/auth/customer/logout", { token });
  const meAfterLogout = await call("GET", "/auth/customer/me", { token });
  check("logout revokes token (reuse after logout is 401)", () => {
    assert.equal(logout.status, 200);
    assert.equal(meAfterLogout.status, 401);
  });

  const noAuth = await call("GET", "/orders");
  check("unauthenticated /orders is 401", () => assert.equal(noAuth.status, 401));

  console.log(`\nAll ${passed} smoke checks passed ✅`);
} finally {
  server.close();
  await mongoose.disconnect().catch(() => {});
}
