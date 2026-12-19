
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { authAPI } from "@/lib/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check existing session
  const fetchCustomer = useCallback(async () => {
    try {
      const { data } = await authAPI.getMe();
      setCustomer(data.customer);
      return data.customer;
    } catch {
      setCustomer(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    authAPI
      .getMe()
      .then(({ data }) => {
        if (!cancelled) setCustomer(data.customer);
      })
      .catch(() => {
        if (!cancelled) setCustomer(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Signup
  const signup = async (formData) => {
    const { data } = await authAPI.signup(formData);
    return data;
  };

  // Login
  const login = async (email) => {
    const { data } = await authAPI.login({ email });
    return data;
  };

  // Verify OTP
  const verifyOTP = async (email, otp, purpose) => {
    const { data } = await authAPI.verifyOTP({
      email,
      otp,
      purpose,
    });

    setCustomer(data.customer);
    return data.customer;
  };

  // Google authentication
  const googleLogin = async (credential) => {
    const { data } = await authAPI.googleLogin(credential);

    setCustomer(data.customer);
    return data.customer;
  };

  // Complete Google profile
  const updateProfile = async (formData) => {
    const { data } = await authAPI.updateMe(formData);

    setCustomer(data.customer);
    return data.customer;
  };

  // Logout
  const logout = async () => {
    try {
      await authAPI.logout();
    } finally {
      setCustomer(null);
    }
  };

  const value = {
    customer,
    loading,
    isAuthenticated: !!customer,

    signup,
    login,
    verifyOTP,
    googleLogin,
    updateProfile,
    logout,
    setCustomer,
    refreshCustomer: fetchCustomer,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
