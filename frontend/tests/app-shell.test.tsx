import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/AppShell";
import { queryDependentMetadata } from "@/lib/vehicleMetadata";
import {
  DEFAULT_VEHICLE_DIAGNOSTICS,
  useExperienceStore,
} from "@/stores/useExperienceStore";
import { useVehicleStore } from "@/stores/useVehicleStore";

vi.mock("@/components/three/PersistentCanvas", () => ({
  PersistentCanvas: () => (
    <div data-testid="persistent-canvas-mock">Mock Persistent 3D Canvas</div>
  ),
}));

describe("AppShell (Redesigned 2-Column Automotive Configurator)", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => queryDependentMetadata({}),
      }))
    );

    useVehicleStore.getState().resetConfiguration();
    useExperienceStore.setState({
      stage: "identity",
      cameraPreset: "exterior",
      activeField: null,
      autoRotate: false,
      cameraResetNonce: 0,
      isTransitioning: false,
      introPlaying: false,
      introCompleted: true,
      introSkipped: true,
      graphicsQuality: "high",
      soundMuted: true,
      reducedMotionOverride: null,
      simplified2DMode: false,
      webglStatus: "ready",
      assetStatus: "ready",
      vehicleDiagnostics: DEFAULT_VEHICLE_DIAGNOSTICS,
    });
  });

  it("renders 2-column layout with 3D stage, 8-field vehicle form, and hides dev HUD", () => {
    render(<AppShell />);

    expect(screen.getByText("Vehicle valuation")).toBeInTheDocument();
    expect(screen.getByText("Estimated market value")).toBeInTheDocument();
    expect(screen.getByText("Vehicle specifications")).toBeInTheDocument();
    expect(screen.getByLabelText("Brand")).toBeInTheDocument();
    expect(screen.getByLabelText("Model")).toBeInTheDocument();
    expect(screen.getByLabelText("Year")).toBeInTheDocument();
    expect(screen.getByLabelText("Mileage (km)")).toBeInTheDocument();
    expect(screen.getByLabelText("Fuel type")).toBeInTheDocument();
    expect(screen.getByLabelText("Transmission")).toBeInTheDocument();
    expect(screen.getByLabelText("Fiscal Horsepower (CV)")).toBeInTheDocument();
    expect(screen.getByLabelText("Engine Capacity (cc)")).toBeInTheDocument();
    expect(screen.getByText("0 / 8 configured")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Estimate price/i })).toBeDisabled();
    expect(screen.getByTestId("persistent-canvas-mock")).toBeInTheDocument();

    expect(screen.queryByLabelText("Developer Diagnostics")).not.toBeInTheDocument();
  });

  it("opens searchable Brand dropdown and triggers context-aware camera focus", () => {
    render(<AppShell />);

    const brandBtn = screen.getByLabelText("Brand");
    fireEvent.click(brandBtn);

    expect(useExperienceStore.getState().activeField).toBe("brand");
    expect(useExperienceStore.getState().cameraPreset).toBe("brandEmblem");
    expect(screen.getByRole("listbox", { name: "Brand" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Volkswagen" })).toBeInTheDocument();
  });

  it("supports 360 rotate toggle and display settings popover", () => {
    render(<AppShell />);

    fireEvent.click(screen.getByRole("button", { name: /360°/i }));
    expect(useExperienceStore.getState().autoRotate).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Display settings/i }));
    fireEvent.click(screen.getByRole("button", { name: "low" }));
    expect(useExperienceStore.getState().graphicsQuality).toBe("low");
  });
});
