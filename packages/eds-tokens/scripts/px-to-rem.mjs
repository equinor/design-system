/**
 * The px-to-rem conversion of the CSS bundle (#5685, ADR-0031), shared by
 * generate-css-bundle.mjs, which runs it on the concatenated export, and
 * src/__tests__/rem-conversion.test.ts, which runs it on CSS of its own.
 * The docs generators that read the bundle and print px import
 * `lengthInPx` and the base from here, so the base is set in one place.
 *
 * The Tokens Studio export gives spacing and font sizes in px. The
 * bundle gives the spacing primitives and the type-scale font sizes in
 * rem, so they follow the default font size a user sets in the browser.
 * Line heights and corner radii alias the spacing primitives with
 * `var()`, so they follow without a rule of their own here.
 *
 * Every px value in the bundle has to be on one of the two lists below,
 * CONVERT_TO_REM or KEEP_PX. A value on neither fails the run, so a token
 * that Tokens Studio adds or renames cannot ship in px without someone
 * deciding which list it belongs on.
 */

/** The root font size the rem values assume, the browser default */
export const REM_BASE_PX = 16

/**
 * The most decimals a rem value may have. A whole number of px divided
 * by 16 never needs more than four (1px is 0.0625rem), so only a
 * fractional px value can need more, and the conversion fails on it
 * rather than round it.
 */
export const MAX_REM_DECIMALS = 4

/** Names whose px value becomes rem */
export const CONVERT_TO_REM = [
  /^--eds-primitives-spacing-\d+$/,
  /^--eds-primitives-type-scale-[a-z\d]+-\d+-font-size$/,
]

/** Names whose px value stays px */
export const KEEP_PX = [
  // The offsets, blur and spread of the shadows behind --eds-elevation-*.
  // A shadow is a visual effect and does not need to grow with text.
  /^--eds-shadow-[a-z\d]+-[a-z\d]+-(?:x|y|blur|spread)$/,
  // 9999px is a sentinel that rounds any element into a pill. 624.9375rem
  // would have the same effect.
  /^--eds-density-corner-radius-pill$/,
]

const DECLARATION = /(--[\w-]+)(\s*:\s*)([^;{}]*);/g
const PX_LENGTH = /(?<![\w.-])-?(?:\d+(?:\.\d*)?|\.\d+)px\b/
const SINGLE_PX_LENGTH = /^(-?(?:\d+(?:\.\d*)?|\.\d+))px$/
const LENGTH = /^(-?(?:\d+(?:\.\d*)?|\.\d+))(px|rem)$/
const UNITLESS_ZERO = /^-?(?:0+(?:\.0*)?|\.0+)$/
const COMMENT = /\/\*[\s\S]*?\*\//g

const matchesAny = (patterns, name) =>
  patterns.some((pattern) => pattern.test(name))

/**
 * `px` in rem, without the unit, or null when that takes more than
 * MAX_REM_DECIMALS decimals. Dividing by 16 only shifts the binary
 * exponent of a float, so the quotient is exact and needs no rounding of
 * its own.
 *
 * @param {number} px
 * @returns {string | null}
 */
export function pxToRem(px) {
  const text = String(px / REM_BASE_PX)
  if (/e/i.test(text)) return null
  const decimals = text.split('.')[1]?.length ?? 0
  return decimals <= MAX_REM_DECIMALS ? text : null
}

/**
 * A length from the bundle in px, whether it is written in px, in rem or
 * as a unitless 0, or null when the value is not a single length. CSS
 * accepts a bare 0 as a length, so an export that writes 0 without a
 * unit still reads as 0px.
 *
 * @param {string | null | undefined} value
 * @returns {number | null}
 */
export function lengthInPx(value) {
  if (UNITLESS_ZERO.test(value?.trim() ?? '')) return 0
  const match = value?.trim().match(LENGTH)
  if (!match) return null
  const number = Number(match[1])
  return match[2] === 'rem' ? number * REM_BASE_PX : number
}

/**
 * Rewrites the px value of every declaration named in CONVERT_TO_REM to
 * rem, and checks that every px value left is named in KEEP_PX. Throws
 * with every problem it finds, so one run lists them all.
 *
 * @param {string} css
 * @returns {{ css: string, converted: number }}
 */
export function convertPxToRem(css) {
  const problems = []
  let converted = 0

  const output = css.replace(
    DECLARATION,
    (declaration, name, separator, value) => {
      if (!matchesAny(CONVERT_TO_REM, name) || !PX_LENGTH.test(value))
        return declaration
      const length = value.trim().match(SINGLE_PX_LENGTH)
      if (!length) {
        problems.push(
          `${name}: ${value.trim()} is not a single px length, so it cannot be converted to rem`,
        )
        return declaration
      }
      const rem = pxToRem(Number(length[1]))
      if (rem === null) {
        problems.push(
          `${name}: ${value.trim()} needs more than ${MAX_REM_DECIMALS} decimals in rem, and the conversion does not round`,
        )
        return declaration
      }
      converted += 1
      return `${name}${separator}${rem}rem;`
    },
  )

  // A name on CONVERT_TO_REM that is still px was reported above
  const unlisted = new Set(
    pxDeclarations(output).filter((declaration) => {
      const name = declaration.slice(0, declaration.indexOf(':'))
      return !matchesAny(KEEP_PX, name) && !matchesAny(CONVERT_TO_REM, name)
    }),
  )
  if (unlisted.size > 0)
    problems.push(
      `px values that are neither converted to rem nor kept in px: ${[...unlisted].join('; ')}. Add each name to CONVERT_TO_REM or KEEP_PX in scripts/px-to-rem.mjs (#5685, ADR-0031)`,
    )

  if (problems.length > 0) throw new Error(problems.join('\n'))
  return { css: output, converted }
}

/**
 * Every declaration, of any property, that has a px length in its value,
 * as `name: value`. Comments are left out, so a px in a comment does not
 * count.
 *
 * @param {string} css
 * @returns {string[]}
 */
export function pxDeclarations(css) {
  return css
    .replace(COMMENT, '')
    .split(/[;{}]/)
    .map((part) => part.trim())
    .filter((part) => part.includes(':') && PX_LENGTH.test(part))
    .map((part) => {
      const colon = part.indexOf(':')
      return `${part.slice(0, colon).trim()}: ${part.slice(colon + 1).trim()}`
    })
}
