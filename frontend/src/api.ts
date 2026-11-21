export const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:3000/api/v1"
).replace(/\/$/, "");
export const TOKEN_KEY = "bugicare.accessToken";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
type Options = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  token?: string | null;
};
export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const token =
    options.token === undefined
      ? sessionStorage.getItem(TOKEN_KEY)
      : options.token;
  const timeout = AbortSignal.timeout(15000);
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      method: options.method || "GET",
      credentials: "omit",
      cache: "no-store",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal
        ? AbortSignal.any([options.signal, timeout])
        : timeout,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      0,
      "Cannot reach BugiCare. Check that the backend is running and the API URL and CORS settings are correct.",
    );
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      token === sessionStorage.getItem(TOKEN_KEY)
    )
      window.dispatchEvent(new Event("bugicare:expired"));
    const messages = Array.isArray(data?.errors) && data.errors.length
      ? data.errors
      : [data?.message || "The request could not be completed."];
    throw new ApiError(
      response.status,
      response.status === 429
        ? "Too many requests. Please wait one minute and try again."
        : [...new Set(messages)].join(" "),
    );
  }
  return data as T;
}
