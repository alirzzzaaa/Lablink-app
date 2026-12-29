import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem("auth");
        if (stored) setUser(JSON.parse(stored));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (userData) => {
    await AsyncStorage.setItem("auth", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const login = async (email, password) => {
    const params = new URLSearchParams();
    params.append("username", email);
    params.append("password", password);

    const { data } = await api.post("/auth/login", params.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    const role = String(data?.role || "").trim().toUpperCase();
    if (!data?.access_token || !["STUDENT", "LAB", "ADMIN"].includes(role)) {
      throw new Error("Login succeeded, but the server returned an invalid account role.");
    }

    return persist({
      token: data.access_token,
      role,
      full_name: data.full_name,
      email,
    });
  };

  const sendOtp = async (full_name, email, password, role) => {
    const { data } = await api.post("/auth/send-otp", {
      full_name,
      email,
      password,
      role,
    });
    return data;
  };

  const verifyOtp = async (email, otp) => {
    const { data } = await api.post("/auth/verify-otp", { email, otp });
    return data;
  };

  const forgotPasswordSendOtp = async (email) => {
    const { data } = await api.post("/auth/forgot-password/send-otp", { email });
    return data;
  };

  const forgotPasswordVerifyOtp = async (email, otp) => {
    const { data } = await api.post("/auth/forgot-password/verify-otp", { email, otp });
    return data;
  };

  const forgotPasswordReset = async (email, otp, new_password) => {
    const { data } = await api.post("/auth/forgot-password/reset", {
      email,
      otp,
      new_password,
    });
    return data;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.patch("/users/me", payload);
    if (user) {
      const next = { ...user, full_name: data.full_name, email: data.email };
      await persist(next);
    }
    return data;
  };

  const logout = async () => {
    await AsyncStorage.removeItem("auth");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        sendOtp,
        verifyOtp,
        forgotPasswordSendOtp,
        forgotPasswordVerifyOtp,
        forgotPasswordReset,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
