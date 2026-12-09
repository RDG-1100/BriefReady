const API = import.meta.env.VITE_API_URL;

export class ApiRequestError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function responseErrorMessage(data, text, statusText) {
  return (
    data?.error?.message ||
    (typeof data?.error === "string" ? data.error : "") ||
    data?.message ||
    text.trim().replace(/\s+/g, " ").slice(0, 200) ||
    statusText ||
    "Request failed"
  );
}

export async function apiRequest(getToken, path, options = {}) {
  if (!API) throw new Error("VITE_API_URL is not configured.");
  const token = await getToken();
  if (!token) throw new Error("Clerk did not provide a session token.");

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    if (response.ok) {
      throw new Error(`The API returned an invalid response (HTTP ${response.status}).`);
    }
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      `HTTP ${response.status}: ${responseErrorMessage(data, text, response.statusText)}`
    );
  }
  return data;
}
