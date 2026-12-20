import type {
  IndicatorType,
  NormalizedFinding,
  ProviderResult,
} from "@/lib/intelligence/types";

const URLHAUS_ENDPOINT = "https://urlhaus-api.abuse.ch/v1/url/";
const THREATFOX_ENDPOINT = "https://threatfox-api.abuse.ch/api/v1/";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_RESPONSE_BYTES = 512_000;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value.slice(0, 2_000) : null;
}

function baseResult(provider: ProviderResult["provider"], startedAt: number) {
  return {
    provider,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
  };
}

function unavailable(provider: ProviderResult["provider"], startedAt: number, message: string): ProviderResult {
  return {
    ...baseResult(provider, startedAt),
    status: "unavailable",
    message,
    findings: [],
  };
}

async function readJson(response: Response): Promise<unknown> {
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_RESPONSE_BYTES) throw new Error("Provider response exceeded the size limit.");
  const text = await response.text();
  if (new TextEncoder().encode(text).byteLength > MAX_RESPONSE_BYTES) {
    throw new Error("Provider response exceeded the size limit.");
  }
  return JSON.parse(text) as unknown;
}

function mapThreatFoxFindings(data: unknown[]): NormalizedFinding[] {
  return data.filter(isRecord).slice(0, 50).map((item) => {
    const threat = safeString(item.threat_type_desc) ?? safeString(item.threat_type) ?? "Threat indicator";
    const malware = safeString(item.malware_printable) ?? safeString(item.malware);
    const ioc = safeString(item.ioc);
    const description = [
      threat,
      malware ? `Associated family: ${malware}` : null,
      ioc ? `Recorded indicator: ${ioc}` : null,
    ].filter(Boolean).join(" · ");
    const confidenceValue = Number(item.confidence_level);

    return {
      type: safeString(item.threat_type) ?? "threat_indicator",
      description,
      confidence: Number.isFinite(confidenceValue) ? Math.max(0, Math.min(1, confidenceValue / 100)) : null,
      reference: safeString(item.reference),
      observedAt: safeString(item.first_seen),
      metadata: {
        iocType: safeString(item.ioc_type),
        malware: safeString(item.malware),
        tags: Array.isArray(item.tags)
          ? item.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 30)
          : [],
        reporter: safeString(item.reporter),
      },
    };
  });
}

export async function lookupThreatFox(
  target: string,
  targetType: IndicatorType,
  authKey: string | undefined,
): Promise<ProviderResult> {
  const startedAt = Date.now();
  if (!authKey) return unavailable("ThreatFox", startedAt, "ABUSECH_AUTH_KEY is not configured.");
  if (targetType === "hash" && target.length === 40) {
    return unavailable("ThreatFox", startedAt, "ThreatFox hash search supports MD5 and SHA-256, not SHA-1.");
  }

  const payload = targetType === "hash"
    ? { query: "search_hash", hash: target }
    : { query: "search_ioc", search_term: target, exact_match: true };

  try {
    const response = await fetch(THREATFOX_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Auth-Key": authKey },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429) {
      return { ...baseResult("ThreatFox", startedAt), status: "rate_limited", message: "ThreatFox rate limit reached.", findings: [] };
    }
    if (!response.ok) {
      return { ...baseResult("ThreatFox", startedAt), status: "error", message: `ThreatFox returned HTTP ${response.status}.`, findings: [] };
    }

    const body = await readJson(response);
    if (!isRecord(body)) throw new Error("ThreatFox returned an invalid response.");
    const queryStatus = safeString(body.query_status);

    if (queryStatus === "no_result") {
      return { ...baseResult("ThreatFox", startedAt), status: "not_found", message: "No exact match was returned by ThreatFox.", findings: [] };
    }
    if (queryStatus !== "ok") {
      return { ...baseResult("ThreatFox", startedAt), status: "error", message: "ThreatFox returned an unexpected query status.", findings: [] };
    }

    const findings = mapThreatFoxFindings(Array.isArray(body.data) ? body.data : []);
    return {
      ...baseResult("ThreatFox", startedAt),
      status: findings.length ? "success" : "not_found",
      message: findings.length ? `${findings.length} matching IOC record(s) returned.` : "No matching IOC records were returned.",
      findings,
    };
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "ThreatFox request timed out."
      : "ThreatFox could not be reached or returned invalid data.";
    return { ...baseResult("ThreatFox", startedAt), status: "error", message, findings: [] };
  }
}

export async function lookupUrlhaus(
  target: string,
  targetType: IndicatorType,
  authKey: string | undefined,
): Promise<ProviderResult> {
  const startedAt = Date.now();
  if (targetType !== "url") {
    return unavailable("URLhaus", startedAt, "URLhaus lookup is currently enabled for URL indicators only.");
  }
  if (!authKey) return unavailable("URLhaus", startedAt, "ABUSECH_AUTH_KEY is not configured.");

  try {
    const body = new URLSearchParams({ url: target });
    const response = await fetch(URLHAUS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Auth-Key": authKey },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429) {
      return { ...baseResult("URLhaus", startedAt), status: "rate_limited", message: "URLhaus rate limit reached.", findings: [] };
    }
    if (!response.ok) {
      return { ...baseResult("URLhaus", startedAt), status: "error", message: `URLhaus returned HTTP ${response.status}.`, findings: [] };
    }

    const payload = await readJson(response);
    if (!isRecord(payload)) throw new Error("URLhaus returned an invalid response.");
    const queryStatus = safeString(payload.query_status);

    if (queryStatus === "no_results") {
      return { ...baseResult("URLhaus", startedAt), status: "not_found", message: "No URL match was returned by URLhaus.", findings: [] };
    }
    if (queryStatus !== "ok") {
      return { ...baseResult("URLhaus", startedAt), status: "error", message: "URLhaus returned an unexpected query status.", findings: [] };
    }

    const tags = Array.isArray(payload.tags)
      ? payload.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 30)
      : [];
    const threat = safeString(payload.threat) ?? "Malware URL listing";
    const urlStatus = safeString(payload.url_status);
    const finding: NormalizedFinding = {
      type: "malware_distribution_url",
      description: `${threat}${urlStatus ? ` · Listing status: ${urlStatus}` : ""}`,
      confidence: null,
      reference: safeString(payload.urlhaus_reference),
      observedAt: safeString(payload.date_added),
      metadata: { urlStatus, tags, reporter: safeString(payload.reporter) },
    };

    return {
      ...baseResult("URLhaus", startedAt),
      status: "success",
      message: "URL match returned by URLhaus.",
      findings: [finding],
    };
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "URLhaus request timed out."
      : "URLhaus could not be reached or returned invalid data.";
    return { ...baseResult("URLhaus", startedAt), status: "error", message, findings: [] };
  }
}
