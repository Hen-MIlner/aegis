# A.E.G.I.S. risk assessment

Rule version: 1.0.0

This is a deterministic triage score, not a probability that an indicator is malicious.

## Coverage and unknown results

- If no provider returns a conclusive result, the score and level remain unknown.
- A provider error, rate limit, timeout, or missing credential is never treated as a clean result.
- If at least one provider completes and none returns a match, the score is 0 (Low). The report explicitly says that no match is not proof of safety.
- Partial provider coverage is called out in the assessment reasons.

## Positive findings

- URLhaus positive listing: base score 85.
- ThreatFox positive IOC: base score 75.
- When a provider supplies confidence, its score is adjusted between 75% and 100% of the base. Missing confidence uses 85% of the base.
- Independent positive providers add 10 points of corroboration, capped at 100.
- The strongest result per provider is used; multiple rows from one provider do not inflate the score.

## Bands

- 0–19: Low
- 20–39: Moderate
- 40–69: High
- 70–100: Critical

These thresholds and weights are initial demo rules and require validation before operational use. AI does not set or modify the score. Human review remains necessary.
