const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

const parseOrigins = (raw: string | undefined): string[] =>
  (raw ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const corsAllowedOrigins = (() => {
  const parsed = parseOrigins(process.env.CORS_ALLOWED_ORIGIN);
  if (parsed.length > 0) {
    return parsed;
  }
  return [API_BASE_URL];
})();

export const appConfig = {
  apiBaseUrl: API_BASE_URL,
  corsAllowedOrigins,
};
