import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Keep development requests same-origin. setupProxy.js forwards /realms to
// Keycloak, avoiding a browser CORS request.
const KEYCLOAK_URL = process.env.REACT_APP_KEYCLOAK_URL || "";
const KEYCLOAK_REALM = process.env.REACT_APP_KEYCLOAK_REALM || "APMC_UNION";
const KEYCLOAK_CLIENT_ID =
  process.env.REACT_APP_KEYCLOAK_CLIENT_ID || "member_registration_service";
const KEYCLOAK_CLIENT_SECRET =
  process.env.REACT_APP_KEYCLOAK_CLIENT_SECRET ||
  "T6Cng2vC4FnlNfG5JDZPcYS8lpf6lPzr";

const AuthContext = createContext(null);

const tokenEndpoint = () => {
  const baseUrl = KEYCLOAK_URL ? KEYCLOAK_URL : "";
  return `${baseUrl}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
};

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

async function requestToken(parameters) {
  const body = new URLSearchParams({
    client_id: KEYCLOAK_CLIENT_ID,
    client_secret: KEYCLOAK_CLIENT_SECRET,
    ...parameters,
  });
  const response = await fetch(tokenEndpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    try {
      const error = JSON.parse(errorText);
      throw new Error(error.error_description || error.error || "Token request failed.");
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("Token request failed.");
      }
      throw error;
    }
  }

  return response.json();
}

function createUser(data, username, existingUser = {}) {
  const payload = decodeJwt(data.access_token);
  return {
    ...existingUser,
    username,
    displayName: typeof payload?.name === "string" ? payload.name.trim() : "",
    roles: getRoles(payload),
    accessToken: data.access_token,
    refreshToken: data.refresh_token || existingUser.refreshToken,
    idToken: data.id_token || existingUser.idToken,
    tokenType: data.token_type,
    expiresIn: data.expires_in,
    // Refresh one minute before expiry. Prefer the JWT expiration when present.
    expiresAt: payload?.exp ? payload.exp * 1000 : Date.now() + Number(data.expires_in || 0) * 1000,
  };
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
    const data = await requestToken({ grant_type: "password", username, password });
    const user = createUser(data, username);

    setAuth(user);
    return user;
  };

  const refreshAccessToken = useCallback(async () => {
    if (!auth?.refreshToken) {
      setAuth(null);
      throw new Error("तुमचे सत्र संपले आहे. कृपया पुन्हा लॉग इन करा.");
    }

    try {
      const data = await requestToken({
        grant_type: "refresh_token",
        refresh_token: auth.refreshToken,
      });
      const refreshedUser = createUser(data, auth.username, auth);
      setAuth(refreshedUser);
      return refreshedUser;
    } catch (error) {
      console.error("Keycloak token refresh failed:", error.message);
      setAuth(null);
      throw new Error("तुमचे सत्र संपले आहे. कृपया पुन्हा लॉग इन करा.");
    }
  }, [auth]);

  useEffect(() => {
    if (!auth?.refreshToken) return undefined;

    const tokenExpiry = auth.expiresAt || decodeJwt(auth.accessToken)?.exp * 1000;
    const refreshIn = Math.max((tokenExpiry || Date.now()) - Date.now() - 60_000, 0);
    const timer = window.setTimeout(() => {
      refreshAccessToken().catch(() => undefined);
    }, refreshIn);

    return () => window.clearTimeout(timer);
  }, [auth, refreshAccessToken]);

  const logout = () => setAuth(null);

  const value = useMemo(
    () => ({
      auth,
      login,
      logout,
      refreshAccessToken,
      isOperator: auth?.roles?.includes("APMC_Operator"),
      isAdmin: auth?.roles?.includes("APMC_Admin"),
    }),
    [auth, refreshAccessToken],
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
