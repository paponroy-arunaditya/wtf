import jwt from "jsonwebtoken";

const isProd = process.env.NODE_ENV === "production";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const signCustomerToken = (customer) =>
  jwt.sign({ sub: customer._id.toString(), role: "customer" }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });

export const setCustomerCookie = (res, token) => {
  res.cookie("customer_token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: THIRTY_DAYS_MS,
  });
};

export const clearCustomerCookie = (res) => {
  res.clearCookie("customer_token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  });
};
