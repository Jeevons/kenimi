import { describe, it, expect } from 'bun:test'
import {
  polynomialNuzzo2024,
  calculateOneRMSingle,
  linearRegression,
  calculateTrainingZones,
  roundLoad,
} from './calculations'

describe('polynomialNuzzo2024', () => {
  it('reps=1 should return 100', () => {
    expect(polynomialNuzzo2024(1)).toBe(100)
  })

  it('AC1: reps=8 should be between 82.5 and 83.5', () => {
    const result = polynomialNuzzo2024(8)
    expect(result).toBeGreaterThanOrEqual(82.5)
    expect(result).toBeLessThanOrEqual(83.5)
  })

  it('reps=30 should be positive and < 60', () => {
    const result = polynomialNuzzo2024(30)
    expect(result).toBeGreaterThan(0)
    expect(result).toBeLessThan(60)
  })

  it('throws for reps < 1', () => {
    expect(() => polynomialNuzzo2024(0)).toThrow()
  })

  it('throws for reps = -1', () => {
    expect(() => polynomialNuzzo2024(-1)).toThrow()
  })

  it('values should be strictly decreasing from reps 1 to 30 (AC6)', () => {
    for (let reps = 1; reps < 30; reps++) {
      expect(polynomialNuzzo2024(reps)).toBeGreaterThan(polynomialNuzzo2024(reps + 1))
    }
  })

  it('reps > 30 uses Brzycki fallback and is less than reps=30 value', () => {
    expect(polynomialNuzzo2024(31)).toBeLessThan(polynomialNuzzo2024(30))
    expect(polynomialNuzzo2024(31)).toBeGreaterThan(0)
  })

  it('all values reps 1-30 are positive and <= 100', () => {
    for (let reps = 1; reps <= 30; reps++) {
      const val = polynomialNuzzo2024(reps)
      expect(val).toBeGreaterThan(0)
      expect(val).toBeLessThanOrEqual(100)
    }
  })

  it('throws for non-integer reps (e.g. 1.5)', () => {
    expect(() => polynomialNuzzo2024(1.5)).toThrow()
  })

  it('throws for reps > 36 (Brzycki undefined)', () => {
    expect(() => polynomialNuzzo2024(37)).toThrow()
  })
})

describe('roundLoad', () => {
  it('AC5: roundLoad(73.27, 0.5) = 73.5', () => {
    expect(roundLoad(73.27, 0.5)).toBe(73.5)
  })

  it('roundLoad(73.0, 0.5) = 73.0', () => {
    expect(roundLoad(73.0, 0.5)).toBe(73)
  })

  it('roundLoad(73.2, 0.25) = 73.25', () => {
    expect(roundLoad(73.2, 0.25)).toBe(73.25)
  })

  it('roundLoad(73.5, 2.5) = 72.5', () => {
    expect(roundLoad(73.5, 2.5)).toBeCloseTo(72.5, 2)
  })

  it('roundLoad(100, 1.0) = 100', () => {
    expect(roundLoad(100, 1.0)).toBe(100)
  })

  it('roundLoad(0.6, 0.25) = 0.5', () => {
    expect(roundLoad(0.6, 0.25)).toBeCloseTo(0.5, 5)
  })

  it('uses default step 0.5 when not specified', () => {
    expect(roundLoad(73.27)).toBe(73.5)
  })
})

describe('calculateOneRMSingle', () => {
  it('AC2: calculateOneRMSingle(75, 8) = (100*75)/polynomialNuzzo2024(8) with 4 decimal precision', () => {
    const result = calculateOneRMSingle(75, 8)
    const expected = (100 * 75) / polynomialNuzzo2024(8)
    expect(result.oneRM).toBeCloseTo(expected, 4)
  })

  it('percentOneRM matches polynomialNuzzo2024(reps)', () => {
    const result = calculateOneRMSingle(75, 8)
    expect(result.percentOneRM).toBe(polynomialNuzzo2024(8))
  })

  it('oneRMRounded is roundLoad(oneRM, 0.5)', () => {
    const result = calculateOneRMSingle(75, 8)
    expect(result.oneRMRounded).toBe(roundLoad(result.oneRM, 0.5))
  })

  it('calculateOneRMSingle(100, 1) = 100 exactly', () => {
    const result = calculateOneRMSingle(100, 1)
    expect(result.oneRM).toBeCloseTo(100, 4)
    expect(result.percentOneRM).toBe(100)
  })

  it('throws for load = 0', () => {
    expect(() => calculateOneRMSingle(0, 8)).toThrow()
  })

  it('throws for negative load', () => {
    expect(() => calculateOneRMSingle(-50, 8)).toThrow()
  })
})

describe('linearRegression', () => {
  it('AC3: valid slope/intercept/rSquared with given points', () => {
    const points = [
      { load: 50, reps: 15 },
      { load: 70, reps: 8 },
      { load: 85, reps: 4 },
    ]
    const result = linearRegression(points)
    expect(result.rSquared).toBeGreaterThanOrEqual(0)
    expect(result.rSquared).toBeLessThanOrEqual(1)
    // slope négatif (plus de reps → charge plus faible)
    expect(result.slope).toBeLessThan(0)
    // 1RM cohérent avec slope * 1 + intercept
    expect(result.oneRM).toBeCloseTo(result.slope * 1 + result.intercept, 4)
  })

  it('throws if less than 2 points', () => {
    expect(() => linearRegression([{ load: 50, reps: 10 }])).toThrow()
  })

  it('rSquared is between 0 and 1', () => {
    const points = [
      { load: 60, reps: 12 },
      { load: 80, reps: 6 },
      { load: 90, reps: 3 },
    ]
    const result = linearRegression(points)
    expect(result.rSquared).toBeGreaterThanOrEqual(0)
    expect(result.rSquared).toBeLessThanOrEqual(1)
  })

  it('oneRM is higher than the heaviest point in the set (extrapolation to 1 rep)', () => {
    const points = [
      { load: 50, reps: 15 },
      { load: 70, reps: 8 },
      { load: 85, reps: 4 },
    ]
    const result = linearRegression(points)
    expect(result.oneRM).toBeGreaterThan(85)
  })

  it('perfectly linear data gives rSquared = 1', () => {
    const points = [
      { load: 100, reps: 1 },
      { load: 80,  reps: 5 },
      { load: 60,  reps: 9 },
    ]
    const result = linearRegression(points)
    expect(result.rSquared).toBeCloseTo(1, 5)
  })

  it('throws if all points have identical reps (zero variance)', () => {
    expect(() => linearRegression([{ load: 50, reps: 8 }, { load: 70, reps: 8 }])).toThrow()
  })
})

describe('calculateTrainingZones', () => {
  it('AC4: returns 4 zones for oneRM=100', () => {
    const zones = calculateTrainingZones(100)
    expect(zones).toHaveLength(4)
  })

  it('AC4: puissance-vitesse [30, 50] for oneRM=100', () => {
    const zones = calculateTrainingZones(100)
    const pv = zones.find(z => z.name === 'puissance-vitesse')
    expect(pv?.minLoad).toBe(30)
    expect(pv?.maxLoad).toBe(50)
  })

  it('AC4: puissance-force [50, 70] for oneRM=100', () => {
    const zones = calculateTrainingZones(100)
    const pf = zones.find(z => z.name === 'puissance-force')
    expect(pf?.minLoad).toBe(50)
    expect(pf?.maxLoad).toBe(70)
  })

  it('AC4: force-maximale [70, null] for oneRM=100', () => {
    const zones = calculateTrainingZones(100)
    const fm = zones.find(z => z.name === 'force-maximale')
    expect(fm?.minLoad).toBe(70)
    expect(fm?.maxLoad).toBeNull()
  })

  it('AC4: hypertrophie-potentielle [30, 80] for oneRM=100', () => {
    const zones = calculateTrainingZones(100)
    const hp = zones.find(z => z.name === 'hypertrophie-potentielle')
    expect(hp?.minLoad).toBe(30)
    expect(hp?.maxLoad).toBe(80)
  })

  it('all zones have Schoenfeld 2021 reference', () => {
    const zones = calculateTrainingZones(100)
    for (const zone of zones) {
      expect(zone.reference).toBe('Schoenfeld 2021')
    }
  })

  it('zones scale proportionally for oneRM=200', () => {
    const zones = calculateTrainingZones(200)
    const pv = zones.find(z => z.name === 'puissance-vitesse')
    expect(pv?.minLoad).toBe(60)
    expect(pv?.maxLoad).toBe(100)
  })

  it('throws for oneRM = 0', () => {
    expect(() => calculateTrainingZones(0)).toThrow()
  })

  it('throws for negative oneRM', () => {
    expect(() => calculateTrainingZones(-100)).toThrow()
  })
})
