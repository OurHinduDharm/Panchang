export const TARA_FIRST_YEAR = 2021;
export const TARA_LAST_YEAR = 2050;
export const TARA_PREVIOUS_UI_LAST_YEAR = 2035;

export function isSupportedTaraYear(year) {
  return Number.isInteger(year) && year >= TARA_FIRST_YEAR && year <= TARA_LAST_YEAR;
}
