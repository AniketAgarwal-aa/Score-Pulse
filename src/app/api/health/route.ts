import { NextResponse } from "next/server";
import { SPORTS_CATALOG } from "@/data/sportsCatalog";
import { getProviderDiagnostics } from "@/lib/providers/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const liveCapable = SPORTS_CATALOG.filter((s) => s.capabilities.liveApi).length;
  const scoringCapable = SPORTS_CATALOG.filter((s) => s.capabilities.scoringEngine).length;

  return NextResponse.json({
    status: "ok",
    service: "ScorePulse — Global Sports Intelligence & Interactive Sports Universe",
    version: "3.0.0",
    timestamp: new Date().toISOString(),
    coverage: {
      totalSportsInTaxonomy: SPORTS_CATALOG.length,
      verifiedLiveApiSports: liveCapable,
      dedicatedScoringEngines: scoringCapable,
    },
    aiProviderConfigured: Boolean(process.env.GEMINI_API_KEY),
    providers: getProviderDiagnostics(),
  });
}
