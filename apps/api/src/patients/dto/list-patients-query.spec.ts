import { describe, it, expect } from 'bun:test'
import { resolveListLimit, ListPatientsQueryDto } from './list-patients-query.dto'

describe('resolveListLimit', () => {
  it('utilise 20 par défaut', () => {
    expect(resolveListLimit(new ListPatientsQueryDto())).toBe(20)
  })

  it('pageSize prime sur limit', () => {
    const q = new ListPatientsQueryDto()
    q.limit = 20
    q.pageSize = 5
    expect(resolveListLimit(q)).toBe(5)
  })

  it('borne à 100 maximum', () => {
    const q = new ListPatientsQueryDto()
    q.limit = 500
    expect(resolveListLimit(q)).toBe(100)
  })
})
