import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_TARGET_LENGTH = 2048;
const HASH_PATTERN = /^(?:[a-fA-F0-9]{32}|[a-fA-F0-9]{40}|[a-fA-F0-9]{64})$/;
const DOMAIN_PATTERN =
  /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\.(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?))+\.?$/;

type TargetType = "url" | "domain" | "ip" | "hash";

function validateIndicator(value: unknown, requestedType: unknown):
  | { ok: true; target: string; target_type: TargetType }
  | { ok: false; message: string } {
  if (typeof value !== "string" || typeof requestedType !== "string") {
    return { ok: false, message: "Enter an indicator and choose its type." };
  }

  const target = value.trim();
  if (!target || target.length > MAX_TARGET_LENGTH) {
    return { ok: false, message: "The indicator must be between 1 and 2048 characters." };
  }

  if (requestedType === "url") {
    try {
      const parsed = new URL(target);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
        return { ok: false, message: "Enter a valid HTTP or HTTPS URL." };
      }
      return { ok: true, target: parsed.toString(), target_type: "url" };
    } catch {
      return { ok: false, message: "Enter a valid HTTP or HTTPS URL." };
    }
  }

  if (requestedType === "domain") {
    const domain = target.toLowerCase().replace(/\.$/, "");
    if (!DOMAIN_PATTERN.test(domain)) {
      return { ok: false, message: "Enter a valid domain name, such as example.com." };
    }
    return { ok: true, target: domain, target_type: "domain" };
  }

  if (requestedType === "ip") {
    if (isIP(target) === 0) {
      return { ok: false, message: "Enter a valid IPv4 or IPv6 address." };
    }
    return { ok: true, target, target_type: "ip" };
  }

  if (requestedType === "hash") {
    if (!HASH_PATTERN.test(target)) {
      return { ok: false, message: "Enter an MD5, SHA-1 or SHA-256 hexadecimal hash." };
    }
    return { ok: true, target: target.toLowerCase(), target_type: "hash" };
  }

  return { ok: false, message: "Choose URL, domain, IP address or file hash." };
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("investigations")
    .select("id, target, target_type, status, risk_level, risk_score, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: "Could not load investigations." }, { status: 500 });
  }

  return NextResponse.json({ investigations: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const input = body as { target?: unknown; target_type?: unknown };
  const validated = validateIndicator(input.target, input.target_type);

  if (!validated.ok) {
    return NextResponse.json({ error: validated.message }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("investigations")
    .insert({
      user_id: user.id,
      target: validated.target,
      target_type: validated.target_type,
    })
    .select("id, target, target_type, status, risk_level, risk_score, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not save the investigation. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ investigation: data }, { status: 201 });
}
