
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
  const router = useRouter();

  const {
    login,
    signup,
    verifyOTP,
  } = useAuth();

  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("form");

  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    whatsappNumber: "",
    ageVerified: false,
  });

  const [otp, setOtp] = useState("");
  const [purpose, setPurpose] = useState("login");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (mode === "signup") {
        if (!form.ageVerified) {
          throw new Error("Please confirm that you are 18 or older.");
        }

        await signup(form);
        setPurpose("signup");
      } else {
        await login(form.email);
        setPurpose("login");
      }

      setStep("otp");
      setMessage("Check your email for the OTP.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const customer = await verifyOTP(
        form.email,
        otp,
        purpose
      );

      if (!customer.profileComplete) {
        router.push("/profile");
      } else {
        router.push("/menu");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md border rounded-2xl p-6 shadow-sm">

        <h1 className="text-3xl font-bold text-center">
          Welcome to WTF
        </h1>

        <p className="text-center text-gray-500 mt-2">
          {step === "otp"
            ? "Verify your email"
            : "Login or create your account"}
        </p>

        {error && (
          <p className="text-red-600 text-sm mt-4">
            {error}
          </p>
        )}

        {message && (
          <p className="text-green-600 text-sm mt-4">
            {message}
          </p>
        )}

        {step === "form" ? (
          <>
            <div className="flex gap-2 my-6">
              <button
                onClick={() => setMode("login")}
                className={`flex-1 py-2 rounded-lg ${
                  mode === "login"
                    ? "bg-orange-600 text-white"
                    : "bg-gray-100"
                }`}
              >
                Login
              </button>

              <button
                onClick={() => setMode("signup")}
                className={`flex-1 py-2 rounded-lg ${
                  mode === "signup"
                    ? "bg-orange-600 text-white"
                    : "bg-gray-100"
                }`}
              >
                Signup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {mode === "signup" && (
                <>
                  <input
                    name="firstName"
                    placeholder="First name"
                    value={form.firstName}
                    onChange={handleChange}
                    required
                    className="w-full border p-3 rounded-lg"
                  />

                  <input
                    name="lastName"
                    placeholder="Last name"
                    value={form.lastName}
                    onChange={handleChange}
                    required
                    className="w-full border p-3 rounded-lg"
                  />

                  <input
                    name="whatsappNumber"
                    placeholder="WhatsApp number (+91...)"
                    value={form.whatsappNumber}
                    onChange={handleChange}
                    required
                    className="w-full border p-3 rounded-lg"
                  />

                  <label className="flex gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="ageVerified"
                      checked={form.ageVerified}
                      onChange={handleChange}
                      required
                    />
                    I confirm that I am 18 years or older.
                  </label>
                </>
              )}

              <input
                type="email"
                name="email"
                placeholder="Email address"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full border p-3 rounded-lg"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 text-white p-3 rounded-lg disabled:opacity-50"
              >
                {loading
                  ? "Please wait..."
                  : mode === "signup"
                    ? "Create Account"
                    : "Continue with Email"}
              </button>

            </form>
          </>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4 mt-6">

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              className="w-full border p-3 rounded-lg text-center tracking-widest"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 text-white p-3 rounded-lg disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("form");
                setOtp("");
                setMessage("");
                setError("");
              }}
              className="w-full text-sm text-gray-500"
            >
              Back
            </button>

          </form>
        )}

      </div>
    </div>
  );
}
