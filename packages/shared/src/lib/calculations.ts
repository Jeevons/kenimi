// STUBS — implémentation complète en Story 1.4

export interface CalculationParams {
  reps: number  // 1–100
  load: number  // 0.5–999.99 kg
}

export interface OneRMResult {
  exact: number
  rounded: number
  percentOneRM: number
}

export interface TrainingZone {
  name: string
  minPercent: number
  maxPercent: number
  minLoad: number
  maxLoad: number
}

export interface LinearRegressionResult {
  slope: number
  intercept: number
  rSquared: number
  oneRM: number
}

// Stubs — seront implémentés en Story 1.4
export function calculateOneRM(_params: CalculationParams): OneRMResult {
  throw new Error('Not implemented — Story 1.4')
}

export function calculateTrainingZones(_oneRM: number): TrainingZone[] {
  throw new Error('Not implemented — Story 1.4')
}

export function linearRegression(_points: CalculationParams[]): LinearRegressionResult {
  throw new Error('Not implemented — Story 1.4')
}

export function roundLoad(_value: number, _step: 0.25 | 0.5 | 1.0 | 2.5): number {
  throw new Error('Not implemented — Story 1.4')
}
