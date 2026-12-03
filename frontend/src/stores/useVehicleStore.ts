import { create } from "zustand";
import {
  applyDependentFieldChange,
  type DependentMetadataOptions,
  type MetadataQueryResult,
  queryDependentMetadata,
  validateVehicleSubmission,
  type VehicleValidationResult,
} from "@/lib/vehicleMetadata";
import { createEmptyVehicleConfiguration } from "@/schemas/vehicle.schema";
import type { VehicleConfiguration, VehicleFieldKey } from "@/types/vehicle";

interface VehicleStoreState {
  configuration: VehicleConfiguration;
  options: DependentMetadataOptions;
  matchingConfigurations: number;
  totalListingsAnalyzed: number;
  autoSelectedFields: VehicleFieldKey[];
  validation: VehicleValidationResult;
  metadataLoading: boolean;
  metadataError: string | null;
  lastPredictionMessage: string | null;

  setField: <K extends keyof VehicleConfiguration>(
    field: K,
    value: VehicleConfiguration[K]
  ) => void;
  setMetadataFromApi: (result: MetadataQueryResult) => void;
  setMetadataLoading: (loading: boolean) => void;
  setMetadataError: (error: string | null) => void;
  setLastPredictionMessage: (message: string | null) => void;
  patchConfiguration: (partial: Partial<VehicleConfiguration>) => void;
  resetConfiguration: () => void;
}

const initialEmpty = createEmptyVehicleConfiguration();
const initialMeta = queryDependentMetadata(initialEmpty);
const initialValidation = validateVehicleSubmission(initialEmpty);

export const useVehicleStore = create<VehicleStoreState>((set) => ({
  configuration: initialEmpty,
  options: initialMeta.options,
  matchingConfigurations: initialMeta.matchingConfigurations,
  totalListingsAnalyzed: initialMeta.totalListingsAnalyzed,
  autoSelectedFields: [],
  validation: initialValidation,
  metadataLoading: false,
  metadataError: null,
  lastPredictionMessage: null,

  setField: (field, value) =>
    set((state) => {
      const { next, autoSelected } = applyDependentFieldChange(state.configuration, field, value);
      const nextMeta = queryDependentMetadata(next);
      const nextValidation = validateVehicleSubmission(next);
      return {
        configuration: next,
        options: nextMeta.options,
        matchingConfigurations: nextMeta.matchingConfigurations,
        autoSelectedFields: autoSelected,
        validation: nextValidation,
        lastPredictionMessage: null,
      };
    }),

  setMetadataFromApi: (result) =>
    set({
      options: result.options,
      matchingConfigurations: result.matchingConfigurations,
      totalListingsAnalyzed: result.totalListingsAnalyzed,
      metadataLoading: false,
      metadataError: null,
    }),

  setMetadataLoading: (metadataLoading) => set({ metadataLoading }),
  setMetadataError: (metadataError) => set({ metadataError, metadataLoading: false }),
  setLastPredictionMessage: (lastPredictionMessage) => set({ lastPredictionMessage }),

  patchConfiguration: (partial) =>
    set((state) => {
      const next = {
        ...state.configuration,
        ...partial,
      };
      const nextMeta = queryDependentMetadata(next);
      const nextValidation = validateVehicleSubmission(next);
      return {
        configuration: next,
        options: nextMeta.options,
        matchingConfigurations: nextMeta.matchingConfigurations,
        autoSelectedFields: [],
        validation: nextValidation,
        lastPredictionMessage: null,
      };
    }),

  resetConfiguration: () => {
    const empty = createEmptyVehicleConfiguration();
    const meta = queryDependentMetadata(empty);
    const validation = validateVehicleSubmission(empty);
    set({
      configuration: empty,
      options: meta.options,
      matchingConfigurations: meta.matchingConfigurations,
      autoSelectedFields: [],
      validation,
      metadataLoading: false,
      metadataError: null,
      lastPredictionMessage: null,
    });
  },
}));
