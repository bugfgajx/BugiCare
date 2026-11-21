// Exact origins only; JWT bearer headers do not need cross-origin cookies.
export function corsOptions() {
  const defaults =
    process.env.NODE_ENV === "production"
      ? ""
      : "http://localhost:5173,http://127.0.0.1:5173";
  const origins = (process.env.CORS_ORIGINS ?? defaults)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const origin of origins) {
    const url = new URL(origin);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin)
      throw new Error(
        "CORS_ORIGINS must contain exact http(s) origins without paths or wildcards.",
      );
  }
  return {
    origin: origins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
    maxAge: 600,
  };
}
