import { describe, expect, it } from 'vitest'
import { CITIES, RO_UNIVERSITIES, getFacultiesForCity } from '@/lib/ro-universities'

describe('RO_UNIVERSITIES data', () => {
  it('has one entry per city, with no duplicate cities', () => {
    expect(CITIES).toHaveLength(RO_UNIVERSITIES.length)
    expect(new Set(CITIES).size).toBe(CITIES.length)
  })

  it('has at least one faculty for every city', () => {
    for (const entry of RO_UNIVERSITIES) {
      expect(entry.faculties.length, entry.city).toBeGreaterThan(0)
    }
  })

  it('has a non-empty name and university for every faculty', () => {
    for (const entry of RO_UNIVERSITIES) {
      for (const f of entry.faculties) {
        expect(f.name.trim(), `${entry.city}: ${JSON.stringify(f)}`).not.toBe('')
        expect(f.university.trim(), `${entry.city}: ${JSON.stringify(f)}`).not.toBe('')
      }
    }
  })
})

describe('CITIES', () => {
  it('preserves the order of RO_UNIVERSITIES', () => {
    expect(CITIES).toEqual(RO_UNIVERSITIES.map(c => c.city))
    expect(CITIES[0]).toBe('București')
  })
})

describe('getFacultiesForCity', () => {
  it('returns the faculties of a known city', () => {
    const faculties = getFacultiesForCity('Brașov')
    expect(faculties.length).toBeGreaterThan(0)
    expect(faculties.some(f => f.university.includes('Transilvania'))).toBe(true)
  })

  it('returns the same array as in RO_UNIVERSITIES', () => {
    const entry = RO_UNIVERSITIES.find(c => c.city === 'Cluj-Napoca')
    expect(entry).toBeDefined()
    expect(getFacultiesForCity('Cluj-Napoca')).toBe(entry!.faculties)
  })

  it('returns an empty array for an unknown city', () => {
    expect(getFacultiesForCity('Atlantida')).toEqual([])
    expect(getFacultiesForCity('')).toEqual([])
  })

  it('matches the city name exactly (diacritics and case matter)', () => {
    expect(getFacultiesForCity('Brasov')).toEqual([])
    expect(getFacultiesForCity('brașov')).toEqual([])
  })
})
