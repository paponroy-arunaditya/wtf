// Smoke test: boots the real Express app (routes, validators, controllers,
// JWT auth, Mongoose document validation) with the database layer stubbed
// in memory, so it needs no MongoDB or external services. It verifies API
// shapes and business logic, not Mongo persistence/indexes — run the app
// against a real MONGO_URI for that.
process.env.JWT_SECRET = process.env.JWT_SECRET || "smoke-test-secret";
process.env.CORS_ORIGINS = "http://localhost:3000";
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

// ---- In-memory stubs -------------------------------------------------------
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const menuDocs = menuData.map(
  (item, i) => new MenuItem({ ...item, slug: slugify(item.name), sortOrder: i })
);
for (const doc of menuDocs) await doc.validate();

const query = (value) => ({
  sort: () => query(value),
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
Customer.findById = async () => customer;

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
// ---------------------------------------------------------------------------

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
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

  for (const label of ["Other", "Home"]) {
    await call("POST", "/profile/addresses", {
      token,
      body: { label, line1: "Some street, Kolkata", area: "Kolkata" },
    });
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

  const noAuth = await call("GET", "/orders");
  check("unauthenticated /orders is 401", () => assert.equal(noAuth.status, 401));

  console.log(`\nAll ${passed} smoke checks passed ✅`);
} finally {
  server.close();
  await mongoose.disconnect().catch(() => {});
}
