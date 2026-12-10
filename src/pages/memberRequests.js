export async function authenticatedFetch(url, options, auth, refreshAccessToken) {
  const send = (token) => fetch(url, {
    ...options,
    headers: {
      ...(options?.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  let response = await send(auth?.accessToken);
  if (response.status === 401 && !options?.signal?.aborted) {
    const refreshedAuth = await refreshAccessToken();
    response = await send(refreshedAuth.accessToken);
  }
  return response;
}

export async function responseError(response, fallback) {
  const body = await response.json().catch(() => ({}));
  throw new Error(body.message || body.error || fallback);
}
