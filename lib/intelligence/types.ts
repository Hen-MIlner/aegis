export type IndicatorType = "url" | "domain" | "ip" | "hash";
export type ProviderStatus = "success" | "not_found" | "rate_limited" | "unavailable" | "error";

export type NormalizedFinding = {
  type: string;
  description: string;
  confidence: number | null;
  reference: string | null;
  observedAt: string | null;
  metadata: Record<string, unknown>;
};

export type ProviderResult = {
  provider: "URLhaus" | "ThreatFox";
  status: ProviderStatus;
  message: string;
  checkedAt: string;
  durationMs: number;
  findings: NormalizedFinding[];
};
