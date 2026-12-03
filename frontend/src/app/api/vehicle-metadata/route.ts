import { type NextRequest, NextResponse } from "next/server";
import { queryDependentMetadata } from "@/lib/vehicleMetadata";

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const yearRaw = searchParams.get("year");
  const cvRaw = searchParams.get("horsepower_cv");

  const yearParsed = yearRaw ? Number(yearRaw) : null;
  const cvParsed = cvRaw ? Number(cvRaw) : null;

  const result = queryDependentMetadata({
    brand: searchParams.get("brand") || null,
    model: searchParams.get("model") || null,
    year: yearParsed !== null && Number.isFinite(yearParsed) ? yearParsed : null,
    fuel: searchParams.get("fuel") || null,
    transmission: searchParams.get("transmission") || null,
    horsepower_cv: cvParsed !== null && Number.isFinite(cvParsed) ? cvParsed : null,
    engine_capacity: searchParams.get("engine_capacity") || null,
  });

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=60",
    },
  });
}
