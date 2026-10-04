// lablink-frontend/src/AuthContext.jsx
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [role, setRole] = useState(null);       // "ADMIN" or "STUDENT"
  const [fullName, setFullName] = useState(null);

  const login = (newToken, newRole, newFullName) => {
    setToken(newToken);
    setRole(newRole);
    setFullName(newFullName);
  };

  const logout = () => {
    setToken(null);
    setRole(null);
    setFullName(null);
  };

  return (
    <AuthContext.Provider value={{ token, role, fullName, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}