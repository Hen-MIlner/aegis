import type { ProviderResult } from "@/lib/intelligence/types";

export const RISK_RULE_VERSION = "1.0.0";

export type RiskAssessment = {
  score: number | null;
  level: "unknown" | "low" | "moderate" | "high" | "critical";
  summary: string;
  reasons: string[];
  coverage: {
    checked: number;
    conclusive: number;
    providers: string[];
  };
};

const BANDS = [
  { max: 19, level: "low" as const },
  { max: 39, level: "moderate" as const },
  { max: 69, level: "high" as const },
  { max: 100, level: "critical" as const },
];

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Deterministic rule-based triage score, not a probability.
 * Provider results are treated as untrusted evidence, not instructions.
 */
export function assessRisk(results: ProviderResult[]): RiskAssessment {
  const conclusive = results.filter(
    (result) => result.status === "success" || result.status === "not_found",
  );
  const positive = results.filter(
    (result) => result.status === "success" && result.findings.length > 0,
  );

  const coverage = {
    checked: results.length,
    conclusive: conclusive.length,
    providers: results.map((result) => result.provider),
  };

  if (conclusive.length === 0) {
    return {
      score: null,
      level: "unknown",
      summary: "Insufficient provider data to assess this indicator.",
      reasons: ["No provider returned a conclusive result. An unavailable lookup is not a clean result."],
      coverage,
    };
  }

  if (positive.length === 0) {
    return {
      score: 0,
      level: "low",
      summary: "No matching threat records were returned by the providers that completed successfully.",
      reasons: [
        "No positive matches were returned.",
        "A low score is not proof that the indicator is safe.",
        ...(conclusive.length < results.length
          ? ["Some provider checks were inconclusive, so coverage is incomplete."]
          : []),
      ],
      coverage,
    };
  }

  const providerScores = positive.map((result) => {
    const base = result.provider === "URLhaus" ? 85 : 75;
    const strongestConfidence = result.findings.reduce((best, finding) => {
      const confidence = finding.confidence;
      return confidence === null ? best : Math.max(best, confidence);
    }, 0);
    const confidenceMultiplier = strongestConfidence > 0
      ? 0.75 + 0.25 * Math.max(0, Math.min(1, strongestConfidence))
      : 0.85;
    return {
      provider: result.provider,
      score: base * confidenceMultiplier,
      findings: result.findings.length,
    };
  });

  const highest = Math.max(...providerScores.map((item) => item.score));
  const corroborationBonus = Math.max(0, providerScores.length - 1) * 10;
  const score = clamp(highest + corroborationBonus);
  const level = BANDS.find((band) => score <= band.max)?.level ?? "critical";
  const reasons = providerScores.map(
    (item) => `${item.provider} returned ${item.findings} positive finding(s).`,
  );

  if (conclusive.length < results.length) {
    reasons.push("Some provider checks were inconclusive, so coverage is incomplete.");
  }
  reasons.push("Score is a deterministic triage rating, not a calibrated probability.");

  return {
    score,
    level,
    summary: `Positive threat intelligence was returned. Current triage level: ${level}.`,
    reasons,
    coverage,
  };
}
