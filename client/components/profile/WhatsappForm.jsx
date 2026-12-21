"use client";

import { useState } from "react";
import { profileAPI } from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

export default function WhatsappForm() {
  const { customer, refreshCustomer } = useAuth();
  const [whatsappNumber, setWhatsappNumber] = useState(customer?.whatsappNumber || "");
  const [altWhatsappNumber, setAltWhatsappNumber] = useState(customer?.altWhatsappNumber || "");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("form"); // form -> otp
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const { data } = await profileAPI.updateWhatsapp({
        whatsappNumber: whatsappNumber.trim(),
        altWhatsappNumber: altWhatsappNumber.trim() || null,
      });
      if (data.verificationRequired) {
        setStep("otp");
      } else {
        await refreshCustomer();
        setSaved(true);
      }
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await profileAPI.verifyWhatsapp(otp.trim());
      await refreshCustomer();
      setStep("form");
      setOtp("");
      setSaved(true);
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  if (step === "otp") {
    return (
      <form onSubmit={verify} className="space-y-4">
        <p className="text-sm text-ink/70">
          We sent a 6-digit OTP to <b>{customer?.email}</b>. Enter it to confirm
          your new WhatsApp number.
        </p>
        <Input
          label="Email OTP"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="••••••"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          required
        />
        <ErrorText>{error}</ErrorText>
        <div className="flex gap-3">
          <Button type="submit" loading={saving}>Confirm change</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => { setStep("form"); setOtp(""); setError(""); }}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="WhatsApp number (with country code)"
        placeholder="+919876543210"
        value={whatsappNumber}
        onChange={(e) => setWhatsappNumber(e.target.value)}
        required
      />
      <Input
        label="Alternate WhatsApp number (optional)"
        placeholder="+91…"
        value={altWhatsappNumber}
        onChange={(e) => setAltWhatsappNumber(e.target.value)}
      />
      <ErrorText>{error}</ErrorText>
      {saved && <p className="text-sm font-semibold text-leaf">✓ Saved</p>}
      <Button type="submit" loading={saving}>Save numbers</Button>
      <p className="text-xs text-ink/50">
        Changing numbers needs an OTP sent to your email, so nobody else can
        hijack your order contact.
      </p>
    </form>
  );
}
