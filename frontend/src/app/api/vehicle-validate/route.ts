import { type NextRequest, NextResponse } from "next/server";
import { validateVehicleSubmission } from "@/lib/vehicleMetadata";
import { createEmptyVehicleConfiguration } from "@/schemas/vehicle.schema";
import type { VehicleConfiguration } from "@/types/vehicle";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const candidate =
    body && typeof body === "object" && "vehicle" in body
      ? (body as { vehicle: Partial<VehicleConfiguration> }).vehicle
      : (body as Partial<VehicleConfiguration>);

  const normalized: VehicleConfiguration = {
    ...createEmptyVehicleConfiguration(),
    ...(candidate && typeof candidate === "object" ? candidate : {}),
  };

  const result = validateVehicleSubmission(normalized);
  return NextResponse.json(result, { status: 200 });
}
