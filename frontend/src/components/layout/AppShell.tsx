"use client";

import { useSyncExternalStore } from "react";
import { VehicleForm } from "@/components/form/VehicleForm";
import { DevDiagnosticsPanel } from "@/components/layout/DevDiagnosticsPanel";
import { Header } from "@/components/layout/Header";
import { PriceDisplay } from "@/components/layout/PriceDisplay";
import { ViewportToolbar } from "@/components/layout/ViewportToolbar";
import { PersistentCanvas } from "@/components/three/PersistentCanvas";

const subscribeNoop = () => () => {};
function getDebugFlag(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return new URLSearchParams(window.location.search).get("debug") === "1";
}
function getServerDebugFlag(): boolean {
  return false;
}

export function AppShell() {
  const showDebug = useSyncExternalStore(subscribeNoop, getDebugFlag, getServerDebugFlag);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#FFFFFF] text-[#111111]">
      <Header />

      {/* Balanced 2-column desktop layout: 3D White Studio (58%) | Data-Driven Form (42%) */}
      <main className="relative grid flex-1 grid-cols-1 lg:h-[calc(100vh-3.5rem)] lg:grid-cols-[58%_42%] lg:overflow-hidden">
        {/* Left: White Studio 3D Vehicle Stage */}
        <section
          aria-label="3D vehicle studio"
          className="relative flex min-h-[380px] flex-col justify-between px-5 py-5 sm:min-h-[460px] sm:px-8 lg:min-h-0 lg:px-10 lg:py-6"
        >
          <div className="relative z-10 shrink-0">
            <PriceDisplay />
          </div>

          <div className="relative my-2 h-[260px] min-h-0 w-full flex-1 sm:h-[340px] lg:my-1 lg:h-auto">
            <PersistentCanvas />
          </div>

          <div className="relative z-10 shrink-0 pt-1">
            <ViewportToolbar />
          </div>
        </section>

        {/* Right: Compact 8-field Data-Driven Vehicle Form + Primary CTA */}
        <section
          aria-label="Vehicle configuration"
          className="border-t border-[#EFEFEF] bg-[#FFFFFF] px-5 py-6 sm:px-8 lg:overflow-y-auto lg:border-t-0 lg:border-l lg:px-9 lg:py-7"
        >
          <VehicleForm />
        </section>
      </main>

      {showDebug && <DevDiagnosticsPanel />}
    </div>
  );
}
