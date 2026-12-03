import { type NextRequest, NextResponse } from "next/server";
import { getEngineCapacityOption, validateVehicleSubmission } from "@/lib/vehicleMetadata";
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

  const validation = validateVehicleSubmission(normalized);
  if (!validation.valid || !validation.complete) {
    return NextResponse.json(
      {
        status: "validation_error",
        message: "Vehicle configuration is incomplete or contains invalid values.",
        validation,
      },
      { status: 422 }
    );
  }

  const capOption = getEngineCapacityOption(normalized.engine_capacity);

  return NextResponse.json(
    {
      status: "model_pending",
      isMock: false,
      message:
        "Configuration is valid and ML-ready. Trained valuation model is not yet connected to this workspace.",
      validatedFeatures: {
        ...normalized,
        engine_capacity_cc: capOption?.cc ?? null,
      },
      validation,
    },
    { status: 503 }
  );
}
