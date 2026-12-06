const endpoint = "/api/v1/payment-collections";
const rupees = new Intl.NumberFormat("en-IN");

export function formatPaymentAmount(amount) {
  const [whole, paise] = amount.split(".");
  return `₹${rupees.format(window.BigInt(whole))}.${paise}`;
}

export function collectionRequest(path, options, session) {
  return authenticatedJsonRequest(endpoint + path, options, session);
}

export async function authenticatedJsonRequest(url, options, session) {
  const send = (token) => fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body && { "Content-Type": "application/json" }),
    },
  });
  let response = await send(session.current.auth?.accessToken);
  if (response.status === 401 && !options.signal?.aborted) {
    const refreshed = await session.current.refreshAccessToken();
    response = await send(refreshed.accessToken);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const errors = body?.validationErrors;
    throw new Error(errors?.length ? errors.join(", ") : body?.message || "The request could not be completed.");
  }
  return body;
}
