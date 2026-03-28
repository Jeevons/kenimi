// Point de données pour régression linéaire
export interface RegressionPoint {
  load: number  // kg — charge soulevée
  reps: number  // répétitions réalisées
}

// Résultat calcul 1RM mode single
export interface OneRMSingleResult {
  oneRM: number          // 1RM exact (4 décimales)
  oneRMRounded: number   // 1RM arrondi (step 0.5 par défaut)
  percentOneRM: number   // %1RM utilisé (polynomialNuzzo2024(reps))
}

// Zone d'entraînement
export interface TrainingZone {
  name: string
  minPercent: number
  maxPercent: number | null   // null = pas de plafond (force maximale)
  minLoad: number
  maxLoad: number | null      // null = pas de plafond
  reference: string           // ex: "Schoenfeld 2021"
}

// Résultat régression linéaire
export interface LinearRegressionResult {
  slope: number
  intercept: number
  rSquared: number
  oneRM: number  // = slope * 1 + intercept (à une rep)
}

/**
 * Table Nuzzo 2024 — %1RM par nombre de reps (1 à 30)
 * Source: Nuzzo JL et al. (2024) Repetitions-to-Failure Prediction
 * Valeurs arrondies à 2 décimales
 */
const NUZZO_2024_TABLE: Record<number, number | undefined> = {
  1:  100.00,
  2:   97.50,
  3:   95.10,
  4:   92.80,
  5:   90.60,
  6:   88.40,
  7:   85.70,
  8:   83.00,
  9:   81.40,
  10:  79.80,
  11:  78.20,
  12:  76.60,
  13:  75.10,
  14:  73.60,
  15:  72.10,
  16:  70.70,
  17:  69.30,
  18:  67.90,
  19:  66.60,
  20:  65.30,
  21:  64.00,
  22:  62.70,
  23:  61.50,
  24:  60.30,
  25:  59.10,
  26:  57.90,
  27:  56.80,
  28:  55.70,
  29:  54.60,
  30:  53.50,
}

export function polynomialNuzzo2024(reps: number): number {
  if (reps < 1) throw new Error('reps must be >= 1')
  if (reps > 30) {
    // Extrapolation linéaire conservative pour reps > 30 (Brzycki fallback)
    return Math.max(0, 102.78 - 2.78 * reps)
  }
  const rounded = Math.round(reps)
  return NUZZO_2024_TABLE[rounded] ?? (NUZZO_2024_TABLE[30] as number)
}

export function roundLoad(value: number, step: 0.25 | 0.5 | 1.0 | 2.5): number {
  return Math.round(value / step) * step
}

export function calculateOneRMSingle(load: number, reps: number): OneRMSingleResult {
  const percent = polynomialNuzzo2024(reps)
  const exact = parseFloat(((100 * load) / percent).toFixed(4))
  const rounded = roundLoad(exact, 0.5)
  return {
    oneRM: exact,
    oneRMRounded: rounded,
    percentOneRM: percent,
  }
}

export function linearRegression(points: RegressionPoint[]): LinearRegressionResult {
  if (points.length < 2) throw new Error('At least 2 points required for linear regression')

  const n = points.length
  const sumX = points.reduce((s, p) => s + p.reps, 0)
  const sumY = points.reduce((s, p) => s + p.load, 0)
  const sumXY = points.reduce((s, p) => s + p.reps * p.load, 0)
  const sumX2 = points.reduce((s, p) => s + p.reps * p.reps, 0)

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n

  const yMean = sumY / n
  const ssTot = points.reduce((s, p) => s + Math.pow(p.load - yMean, 2), 0)
  const ssRes = points.reduce((s, p) => s + Math.pow(p.load - (slope * p.reps + intercept), 2), 0)
  const rSquared = ssTot === 0 ? 1 : 1 - ssRes / ssTot

  const oneRM = slope * 1 + intercept

  return {
    slope: parseFloat(slope.toFixed(6)),
    intercept: parseFloat(intercept.toFixed(6)),
    rSquared: parseFloat(Math.max(0, Math.min(1, rSquared)).toFixed(6)),
    oneRM: parseFloat(oneRM.toFixed(4)),
  }
}

export function calculateTrainingZones(oneRM: number): TrainingZone[] {
  const definitions: Array<{
    name: string
    minPercent: number
    maxPercent: number | null
    reference: string
  }> = [
    { name: 'puissance-vitesse',        minPercent: 30, maxPercent: 50,   reference: 'Schoenfeld 2021' },
    { name: 'puissance-force',          minPercent: 50, maxPercent: 70,   reference: 'Schoenfeld 2021' },
    { name: 'force-maximale',           minPercent: 70, maxPercent: null,  reference: 'Schoenfeld 2021' },
    { name: 'hypertrophie-potentielle', minPercent: 30, maxPercent: 80,   reference: 'Schoenfeld 2021' },
  ]

  return definitions.map(z => ({
    ...z,
    minLoad: roundLoad((z.minPercent / 100) * oneRM, 0.5),
    maxLoad: z.maxPercent !== null ? roundLoad((z.maxPercent / 100) * oneRM, 0.5) : null,
  }))
}
