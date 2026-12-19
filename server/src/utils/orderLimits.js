// Order-abuse sanity caps (H2). Menu items are ≤₹100 and the owner
// delivers himself on COD, so these generous-but-finite limits stop
// fake/spam orders without blocking real family orders.
export const MAX_ORDER_LINES = 10; // distinct item+variant lines
export const MAX_QTY_PER_LINE = 20;
export const MAX_TOTAL_UNITS = 50;
export const MAX_ORDER_SUBTOTAL = 2000; // ₹, food subtotal before delivery fee
export const MAX_DELIVERY_RADIUS_KM = 15;
