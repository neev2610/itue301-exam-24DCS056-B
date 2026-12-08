import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

function readStoredCustomer() {
  try {
    const raw = localStorage.getItem("customer");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  // Initialize state from localStorage so page refresh keeps the session
  const [customer, setCustomer] = useState(readStoredCustomer);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [role, setRole] = useState(() => localStorage.getItem("role"));

  const login = (data) => {
    const userRole = data.customer?.role || null;
    setCustomer(data.customer);
    setToken(data.token);
    setRole(userRole);

    localStorage.setItem("token", data.token);
    localStorage.setItem("customer", JSON.stringify(data.customer));
    if (userRole) {
      localStorage.setItem("role", userRole);
    }
  };

  const logout = () => {
    setCustomer(null);
    setToken(null);
    setRole(null);

    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    localStorage.removeItem("role");
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
