import { describe, expect, test } from 'vitest'
import { deltaE } from './color'
import { simulateCVD, type CVDType } from './cvd'
import {
  CVD_MIN_DELTA_E,
  checkDatavizCategory,
  minPairContrast,
  minPairDeltaE,
  scoreCVDSafety,
  scoreDatavizSeries,
} from './dataviz-a11y'
import { SCHEMES, TS_DATAVIZ, type Scheme } from '@/config/tokensStudio'

describe('simulateCVD', () => {
  test('returns the input unchanged for "none"', () => {
    expect(simulateCVD('#3d7bff', 'none')).toBe('#3d7bff')
  })

  test('returns a valid hex for each dichromacy', () => {
    for (const type of ['protanopia', 'deuteranopia', 'tritanopia'] as const) {
      expect(simulateCVD('#cc0000', type)).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  test('applies the Machado (2009) matrix in linear RGB', () => {
    // Linear red (1, 0, 0) becomes the first column of the protanopia
    // matrix, (0.152286, 0.114503, 0), which is #6d5f00 in sRGB. Applied to
    // gamma-encoded values it would be #271d00.
    expect(simulateCVD('#ff0000', 'protanopia')).toBe('#6d5f00')
  })

  test('keeps white and black under each dichromacy', () => {
    for (const type of ['protanopia', 'deuteranopia', 'tritanopia'] as const) {
      expect(simulateCVD('#ffffff', type)).toBe('#ffffff')
      expect(simulateCVD('#000000', type)).toBe('#000000')
    }
  })

  test('shows achromatopsia as the grey of the relative luminance', () => {
    // The luminance of red is 0.2126 in linear RGB, which is #7f7f7f
    expect(simulateCVD('#ff0000', 'achromatopsia')).toBe('#7f7f7f')
  })

  test('collapses a red/green pair under deuteranopia', () => {
    const before = minPairDeltaE(['#cc0000', '#00aa00'])
    const after = minPairDeltaE([
      simulateCVD('#cc0000', 'deuteranopia'),
      simulateCVD('#00aa00', 'deuteranopia'),
    ])
    expect(after).toBeLessThan(before)
  })
})

describe('minPair helpers', () => {
  test('minPairContrast of black + white is 21', () => {
    expect(minPairContrast(['#000000', '#ffffff'])).toBeCloseTo(21, 0)
  })

  test('single-colour input yields Infinity (no pairs)', () => {
    expect(minPairContrast(['#123456'])).toBe(Infinity)
    expect(minPairDeltaE(['#123456'])).toBe(Infinity)
  })
})

describe('scoreCVDSafety', () => {
  test('scores all three dichromacies with a worst-pair index', () => {
    const scores = scoreCVDSafety(['#cc0000', '#00aa00', '#0000cc'])
    expect(scores.map((s) => s.type)).toEqual([
      'protanopia',
      'deuteranopia',
      'tritanopia',
    ])
    for (const s of scores) {
      expect(s.worstPair).toHaveLength(2)
      expect(s.minDeltaE).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('checkDatavizCategory', () => {
  const backgrounds = { canvas: '#f5f5f5', surface: '#ffffff' }
  const texts = [
    { token: 'text.primary', hex: '#000000' },
    { token: 'text.inverted', hex: '#ffffff' },
  ]

  test('picks the text colour that reads on both steps 1 and 2', () => {
    const light = checkDatavizCategory(
      ['#eeeeee', '#dddddd', '#777777', '#444444', '#222222'],
      backgrounds,
      texts,
    )
    expect(light.text.token).toBe('text.primary')
    expect(light.textOnStep1.ratio).toBeGreaterThan(15)

    const dark = checkDatavizCategory(
      ['#111111', '#222222', '#777777', '#bbbbbb', '#dddddd'],
      backgrounds,
      texts,
    )
    expect(dark.text.token).toBe('text.inverted')
  })

  test('measures step 4 against canvas and surface and the chart steps against surface', () => {
    const check = checkDatavizCategory(
      ['#eeeeee', '#dddddd', '#777777', '#000000', '#000000'],
      backgrounds,
      texts,
    )
    expect(check.step4OnSurface).toBeCloseTo(21, 0)
    expect(check.step4OnCanvas).toBeLessThan(check.step4OnSurface)
    expect(check.step4Chart.ratio).toBeCloseTo(21, 0)
    expect(check.step4Chart.lc).toBeGreaterThan(100)
    expect(check.step3Chart.ratio).toBeGreaterThan(4)
    expect(check.step3Chart.ratio).toBeLessThan(5)
  })
})

describe('scoreDatavizSeries', () => {
  test('scores the first five series at the given step', () => {
    const ramps = Array.from({ length: 7 }, (_, i) =>
      Array.from({ length: 5 }, (_, s) =>
        s === 2
          ? [
              '#cc0000',
              '#00aa00',
              '#0000cc',
              '#cccc00',
              '#cc00cc',
              '#000000',
              '#ffffff',
            ][i]
          : '#808080',
      ),
    )
    const step3 = scoreDatavizSeries(ramps, 3)
    expect(step3.map((s) => s.type)).toEqual([
      'protanopia',
      'deuteranopia',
      'tritanopia',
    ])
    // Black and white (series 6 and 7) are left out, so no pair reaches
    // their index
    for (const s of step3) {
      expect(Math.max(...s.worstPair)).toBeLessThan(5)
      expect(s.minDeltaE).toBeGreaterThan(0)
    }
    // Every series is the same grey at step 1
    for (const s of scoreDatavizSeries(ramps, 1)) {
      expect(s.minDeltaE).toBe(0)
    }
  })
})

describe('the shipped categorical colours', () => {
  const colour = (scheme: Scheme, cat: number, step: number) =>
    TS_DATAVIZ[scheme][`dataviz.cat.${cat}.${step}`]

  const simulatedDeltaE = (a: string, b: string, type: CVDType) =>
    deltaE(simulateCVD(a, type), simulateCVD(b, type), 'OK', true)

  // The pairs where the matrices used before Machado (2009) and Machado
  // disagree (#5882). The first three were reported as distinct and can be
  // confused; the last two were reported as confusable and are distinct.
  // cat.8 and cat.10 are only just below the floor.
  describe.each(SCHEMES)('step 3, %s', (scheme) => {
    test.each([
      { a: 1, b: 7, type: 'protanopia', distinct: false },
      { a: 4, b: 8, type: 'deuteranopia', distinct: false },
      { a: 8, b: 10, type: 'protanopia', distinct: false },
      { a: 5, b: 7, type: 'protanopia', distinct: true },
      { a: 2, b: 10, type: 'tritanopia', distinct: true },
    ] as const)(
      'cat.$a and cat.$b under $type: distinct is $distinct',
      ({ a, b, type, distinct }) => {
        const d = simulatedDeltaE(
          colour(scheme, a, 3),
          colour(scheme, b, 3),
          type,
        )
        expect(d >= CVD_MIN_DELTA_E).toBe(distinct)
      },
    )
  })

  test.each(SCHEMES)(
    'keeps cat.1 to cat.5 apart under every dichromacy at steps 3 and 4, %s',
    (scheme) => {
      const ramps = [1, 2, 3, 4, 5].map((cat) =>
        [1, 2, 3, 4, 5].map((step) => colour(scheme, cat, step)),
      )
      for (const step of [3, 4]) {
        for (const s of scoreDatavizSeries(ramps, step)) {
          expect(s.minDeltaE).toBeGreaterThanOrEqual(CVD_MIN_DELTA_E)
        }
      }
    },
  )
})
