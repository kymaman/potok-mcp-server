/** Native fetch REST client for the Potok Developer API v1. */

export class PotokApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "PotokApiError";
  }
}

export interface PotokClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_BASE_URL = "https://api.potok.now";

export function validateBaseUrl(raw?: string): string {
  const url = new URL((raw || DEFAULT_BASE_URL).trim().replace(/\/+$/, ""));
  const isLoopback = url.hostname === "127.0.0.1" || url.hostname === "::1" || url.hostname === "localhost";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback)) {
    throw new Error("POTOK_API_URL must use https:// (or loopback http:// for local testing).");
  }
  return url.origin;
}

export class PotokClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: PotokClientOptions) {
    if (!opts.apiKey || !opts.apiKey.trim()) {
      throw new Error("Missing POTOK_API_KEY.");
    }
    this.apiKey = opts.apiKey.trim();
    this.baseUrl = validateBaseUrl(opts.baseUrl);
    this.timeoutMs = opts.timeoutMs ?? 20_000;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  private sanitizeError(status: number, code: string): string {
    if (status === 401) return "Authentication failed: check your Potok API key.";
    if (status === 402) return "Recording is limited: unlock it in your Potok account.";
    if (status === 403) return `Permission denied (${code}). Ensure your API key includes the required scope.`;
    if (status === 404) return "Requested resource was not found.";
    if (status === 429) return "Rate limit exceeded. Retry shortly.";
    return `Potok API error (HTTP ${status}: ${code}).`;
  }

  async request<T = unknown>(
    method: string,
    path: string,
    options?: { body?: unknown; rawBody?: Uint8Array; headers?: Record<string, string>; responseType?: "json" | "text" | "bytes" },
  ): Promise<T> {
    const url = `${this.baseUrl}/api/v1${path.startsWith("/") ? path : "/" + path}`;
    const maxAttempts = 2;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const headers: Record<string, string> = {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/json",
          ...(options?.headers || {}),
        };

        let body: BodyInit | undefined;
        if (options?.rawBody !== undefined) {
          body = Buffer.from(options.rawBody);
        } else if (options?.body !== undefined) {
          headers["Content-Type"] = "application/json";
          body = JSON.stringify(options.body);
        }

        const resp = await this.fetchImpl(url, {
          method,
          headers,
          body,
          signal: controller.signal,
          redirect: "error",
        });

        if (resp.status === 429 || resp.status >= 500) {
          if (attempt + 1 < maxAttempts) {
            await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
            continue;
          }
        }

        if (!resp.ok) {
          let errCode = `http_${resp.status}`;
          try {
            const parsed = (await resp.json()) as { error?: string };
            if (parsed?.error) errCode = parsed.error;
          } catch {
            // ignore non-json error body
          }
          throw new PotokApiError(resp.status, errCode, this.sanitizeError(resp.status, errCode));
        }

        if (options?.responseType === "text") return (await resp.text()) as T;
        if (options?.responseType === "bytes") return new Uint8Array(await resp.arrayBuffer()) as T;
        return (await resp.json()) as T;
      } catch (err) {
        if (err instanceof PotokApiError) throw err;
        if (attempt + 1 >= maxAttempts) {
          throw new PotokApiError(503, "network_error", "Unable to reach Potok API.");
        }
      } finally {
        clearTimeout(timer);
      }
    }
    throw new PotokApiError(503, "network_error", "Unable to reach Potok API.");
  }
}
