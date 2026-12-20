import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { lookupThreatFox, lookupUrlhaus } from "@/lib/intelligence/abusech";
import { assessRisk, RISK_RULE_VERSION } from "@/lib/intelligence/risk";
import type { IndicatorType, ProviderResult } from "@/lib/intelligence/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const { data: investigation, error: investigationError } = await supabase
    .from("investigations")
    .select("id, target, target_type, user_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (investigationError || !investigation) {
    return NextResponse.json({ error: "Investigation not found." }, { status: 404 });
  }

  const targetType = investigation.target_type as IndicatorType;
  if (!["url", "domain", "ip", "hash"].includes(targetType)) {
    return NextResponse.json({ error: "Unsupported indicator type." }, { status: 400 });
  }

  const { data: sources, error: sourcesError } = await supabase
    .from("threat_sources")
    .select("id, name")
    .eq("enabled", true)
    .in("name", ["URLhaus", "ThreatFox"]);

  if (sourcesError) {
    return NextResponse.json({ error: "Could not load intelligence source configuration." }, { status: 500 });
  }

  const sourceIds = new Map((sources ?? []).map((source) => [source.name, source.id]));
  const authKey = process.env.ABUSECH_AUTH_KEY;

  const { error: collectingError } = await supabase
    .from("investigations")
    .update({ status: "collecting", updated_at: new Date().toISOString(), completed_at: null })
    .eq("id", investigation.id)
    .eq("user_id", user.id);

  if (collectingError) {
    return NextResponse.json({ error: "Could not start intelligence collection." }, { status: 500 });
  }

  const results: ProviderResult[] = await Promise.all([
    lookupUrlhaus(investigation.target, targetType, authKey),
    lookupThreatFox(investigation.target, targetType, authKey),
  ]);

  const assessment = assessRisk(results);
  const evidenceRows = results.map((result) => ({
    user_id: user.id,
    investigation_id: investigation.id,
    source_id: sourceIds.get(result.provider) ?? null,
    finding_type: "provider_check",
    finding_data: {
      provider: result.provider,
      status: result.status,
      message: result.message,
      checkedAt: result.checkedAt,
      durationMs: result.durationMs,
      findings: result.findings,
    },
    confidence: null,
    source_reference: result.findings.find((finding) => finding.reference)?.reference ?? null,
    collected_at: result.checkedAt,
  }));

  const { error: evidenceError } = await supabase.from("evidence").insert(evidenceRows);
  if (evidenceError) {
    await supabase
      .from("investigations")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("id", investigation.id)
      .eq("user_id", user.id);
    return NextResponse.json({ error: "Provider checks ran, but their results could not be saved." }, { status: 500 });
  }

  const completedAt = new Date().toISOString();
  // Collection completed successfully even when provider coverage is inconclusive.
  // The separate risk_level="unknown" field communicates that no reliable score exists.
  const finalStatus = "completed";
  const { error: updateError } = await supabase
    .from("investigations")
    .update({
      status: finalStatus,
      risk_score: assessment.score,
      risk_level: assessment.level,
      risk_rule_version: RISK_RULE_VERSION,
      updated_at: completedAt,
      completed_at: completedAt,
    })
    .eq("id", investigation.id)
    .eq("user_id", user.id);

  if (updateError) {
    return NextResponse.json({ error: "Results were saved, but the assessment could not be saved." }, { status: 500 });
  }

  return NextResponse.json({
    investigationId: investigation.id,
    status: finalStatus,
    providers: results,
    assessment: { ...assessment, ruleVersion: RISK_RULE_VERSION },
    note: "Passive lookups only. The submitted target was not opened or executed.",
  });
}
