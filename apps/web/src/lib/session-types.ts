export type TestMode = "single" | "multiple";
export type SessionStatus = "draft" | "completed" | "archived";

export interface TrainingZoneDto {
  id: string;
  name: string;
  minPercentOneRM: number | null;
  maxPercentOneRM: number | null;
  minLoad: number;
  maxLoad: number | null;
  reference: string | null;
}

export interface CalculationResultDto {
  id: string;
  mode: TestMode;
  oneRM: number;
  oneRMRounded: number;
  percentOneRM: number | null;
  slope: number | null;
  intercept: number | null;
  rSquared: number | null;
  formulaVersion: string;
  calculatedAt: string; // ISO datetime
}

export interface TestEntryDto {
  id: string;
  orderIndex: number;
  load: number;
  reps: number;
  loadType: "light" | "heavy";
  notes: string | null;
}

export interface SessionDto {
  id: string;
  patientId: string;
  exerciseId: string;
  mode: TestMode;
  sessionDate: string; // YYYY-MM-DD
  amplitudeConfirmed: boolean;
  tempoConfirmed: boolean;
  notes: string | null;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SessionDetailDto {
  session: SessionDto;
  entries: TestEntryDto[];
  result: CalculationResultDto;
  zones: TrainingZoneDto[];
  patient: { firstName: string; lastName: string };
  exercise: { name: string };
}

export interface CreateSessionPayload {
  patientId: string;
  exerciseId: string;
  mode: TestMode;
  sessionDate: string; // YYYY-MM-DD
  amplitudeConfirmed: boolean;
  tempoConfirmed: boolean;
  notes?: string;
  entries: Array<{
    orderIndex: number;
    load: number;
    reps: number;
    loadType?: "light" | "heavy";
    notes?: string;
  }>;
}
