import { NextRequest, NextResponse } from "next/server";
import {
  validateWorkloadInput,
  WORKLOAD_TEMPLATES,
  type WorkloadInput,
} from "@/lib/cloudwise-engine";

function extractNumberNear(
  text: string,
  patterns: RegExp[],
  fallback: number
): number {
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      const cleaned = Number(m[1].replace(/,/g, ""));
      if (Number.isFinite(cleaned) && cleaned >= 0) {
        return cleaned;
      }
    }
  }
  return fallback;
}

function parseLocally(description: string): WorkloadInput {
  const lower = description.toLowerCase();

  // Determine base curve pattern
  let baseTemplate = WORKLOAD_TEMPLATES[0].input;
  if (
    lower.includes("food") ||
    lower.includes("delivery") ||
    lower.includes("lunch") ||
    lower.includes("dinner")
  ) {
    baseTemplate = WORKLOAD_TEMPLATES[1].input;
  } else if (
    lower.includes("flash") ||
    lower.includes("ecommerce") ||
    lower.includes("e-commerce") ||
    lower.includes("sale") ||
    lower.includes("ticket")
  ) {
    baseTemplate = WORKLOAD_TEMPLATES[2].input;
  } else if (
    lower.includes("crm") ||
    lower.includes("small team") ||
    lower.includes("internal tool") ||
    lower.includes("steady")
  ) {
    baseTemplate = WORKLOAD_TEMPLATES[3].input;
  } else if (
    lower.includes("consortium") ||
    lower.includes("inter-college") ||
    lower.includes("partner college") ||
    lower.includes("community")
  ) {
    baseTemplate = WORKLOAD_TEMPLATES[4].input;
  }

  const users = Math.max(
    1,
    Math.round(
      extractNumberNear(
        lower,
        [
          /(\d[\d,]*)\s*(?:users?|students?|customers?|employees?|people)/i,
          /users?\s*(?:of|:|=)?\s*(\d[\d,]*)/i,
        ],
        baseTemplate.users
      )
    )
  );

  const storageGb = Math.round(
    extractNumberNear(
      lower,
      [
        /(\d[\d,]*)\s*gb\s*(?:of\s*)?(?:storage|disk|database|db|files)/i,
        /storage\s*(?:of|:|=)?\s*(\d[\d,]*)\s*gb/i,
      ],
      baseTemplate.storageGb
    )
  );

  const dataOutGb = Math.round(
    extractNumberNear(
      lower,
      [
        /(\d[\d,]*)\s*gb\s*(?:of\s*)?(?:transfer|egress|bandwidth|data[- ]?out|outbound)/i,
        /(?:transfer|egress|data[- ]?out)\s*(?:of|:|=)?\s*(\d[\d,]*)\s*gb/i,
      ],
      baseTemplate.dataOutGb
    )
  );

  const mentionedPeakRps = extractNumberNear(
    lower,
    [
      /(?:peak(?:ing)?(?:\s+at)?|up\s+to|max(?:imum)?)\s*(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*per\s*second)/i,
      /(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*per\s*second)/i,
    ],
    -1
  );

  let trafficCurve = [...baseTemplate.trafficCurve];
  if (mentionedPeakRps > 0) {
    const currentPeak = Math.max(...trafficCurve, 1);
    const scale = mentionedPeakRps / currentPeak;
    trafficCurve = trafficCurve.map((v) => Math.max(1, Math.round(v * scale)));
  }

  const osControlNeeded =
    /(?:need|require|want|with)\s+(?:os|root|kernel|linux|custom\s+vm|docker)/i.test(
      lower
    ) && !/(?:no|without|don't\s+need|do\s+not\s+need)\s+os/i.test(lower)
      ? true
      : /(?:no|without|don't\s+need|do\s+not\s+need)\s+os/i.test(lower)
        ? false
        : baseTemplate.osControlNeeded;

  const dataOnCampus =
    /(?:stay\s+on\s+campus|on[- ]?campus|on[- ]?premise|campus\s+residency|private\s+data|local\s+campus)/i.test(
      lower
    ) &&
    !/(?:public\s+cloud|no\s+campus|doesn't\s+need\s+to\s+stay|not\s+on\s+campus)/i.test(
      lower
    )
      ? true
      : /(?:public\s+cloud|no\s+campus|not\s+on\s+campus)/i.test(lower)
        ? false
        : baseTemplate.dataOnCampus;

  const multiInstitution =
    /(?:consortium|inter-college|multiple\s+colleges|partner\s+colleges|community\s+cloud)/i.test(
      lower
    );

  const snippet = description.trim().slice(0, 48);
  return {
    name: snippet.length >= 6 ? `AI: ${snippet}` : baseTemplate.name,
    users,
    trafficCurve,
    storageGb,
    dataOutGb,
    osControlNeeded,
    dataOnCampus,
    multiInstitution,
  };
}

export async function POST(req: NextRequest) {
  let body: { description?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 10) {
    return NextResponse.json(
      {
        error:
          "Please describe your workload in at least 10 characters (e.g., users, peak traffic time, storage, campus residency).",
      },
      { status: 400 }
    );
  }

  const hfToken = process.env.HUGGINGFACE_API_KEY?.trim();
  if (hfToken) {
    try {
      const prompt = `Convert this cloud workload description into strict JSON matching this schema:
{"name": string, "users": integer, "trafficCurve": [24 numbers representing req/s for hours 0..23], "storageGb": number, "dataOutGb": number, "osControlNeeded": boolean, "dataOnCampus": boolean, "multiInstitution": boolean}
Return ONLY valid JSON, no markdown.
Description: ${description}`;

      const res = await fetch(
        "https://router.huggingface.co/hf-inference/models/Qwen/Qwen2.5-7B-Instruct/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "Qwen/Qwen2.5-7B-Instruct",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 450,
            temperature: 0.1,
          }),
          signal: AbortSignal.timeout(12_000),
        }
      );

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content ?? "";
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const validation = validateWorkloadInput(parsed);
          if (validation.valid && validation.data) {
            return NextResponse.json(
              {
                ok: true,
                source: "huggingface",
                model: "Qwen/Qwen2.5-7B-Instruct",
                input: validation.data,
              },
              { status: 200 }
            );
          }
        }
      }
    } catch {
      // Fall back gracefully to local NLP parser
    }
  }

  const parsedInput = parseLocally(description);
  const validation = validateWorkloadInput(parsedInput);
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      {
        error: "Could not interpret workload parameters cleanly.",
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      source: "local-nlp",
      model: "CloudWise Rule-NLP Fallback",
      input: validation.data,
    },
    { status: 200 }
  );
}
