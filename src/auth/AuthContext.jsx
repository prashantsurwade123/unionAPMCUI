import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const KEYCLOAK_URL = process.env.REACT_APP_KEYCLOAK_URL || "";
const KEYCLOAK_REALM = process.env.REACT_APP_KEYCLOAK_REALM || "APMC_UNION";
const KEYCLOAK_CLIENT_ID =
  process.env.REACT_APP_KEYCLOAK_CLIENT_ID || "member_registration_service";
const KEYCLOAK_CLIENT_SECRET =
  process.env.REACT_APP_KEYCLOAK_CLIENT_SECRET ||
  "T6Cng2vC4FnlNfG5JDZPcYS8lpf6lPzr";

const AuthContext = createContext(null);

function decodeJwt(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch (error) {
    console.error("Failed to decode JWT", error);
    return null;
  }
}

function getRoles(tokenPayload) {
  if (!tokenPayload) return [];
  const realmRoles = tokenPayload.realm_access?.roles || [];
  const resourceRoles = Object.values(tokenPayload.resource_access || {}).flatMap(
    (resource) => resource.roles || [],
  );
  return Array.from(new Set([...realmRoles, ...resourceRoles]));
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const stored = localStorage.getItem("auth");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (auth) {
      localStorage.setItem("auth", JSON.stringify(auth));
    } else {
      localStorage.removeItem("auth");
    }
  }, [auth]);

  const login = async ({ username, password }) => {
    const body = new URLSearchParams();
    body.append("grant_type", "password");
    body.append("client_id", KEYCLOAK_CLIENT_ID);
    body.append("client_secret", KEYCLOAK_CLIENT_SECRET);
    body.append("username", username);
    body.append("password", password);

    const baseUrl = KEYCLOAK_URL ? KEYCLOAK_URL : "";
    const response = await fetch(
      `${baseUrl}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Keycloak login error:", errorText);
      throw new Error("Login failed. Please check your credentials.");
    }

    const data = await response.json();
    const payload = decodeJwt(data.access_token);
    const roles = getRoles(payload);

    const user = {
      username,
      roles,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      idToken: data.id_token,
      tokenType: data.token_type,
      expiresIn: data.expires_in,
    };

    setAuth(user);
    return user;
  };

  const logout = () => setAuth(null);

  const value = useMemo(
    () => ({
      auth,
      login,
      logout,
      isOperator: auth?.roles?.includes("APMC_Operator"),
      isAdmin: auth?.roles?.includes("APMC_Admin"),
    }),
    [auth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
