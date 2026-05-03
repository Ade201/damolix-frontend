type RawCountryOption = {
  code: string;
  label: string;
  native: string;
  dialCode: string;
  dialCodes: string[];
  currency: string;
  currencies: string[];
};

type RawDialCodeOption = {
  dialCode: string;
  label: string;
  countryCode: string;
};
import * as geoCatalog from "../shared/geoCatalog";
const geoCatalogApi = geoCatalog as {
  COUNTRY_OPTIONS: RawCountryOption[];
  DIAL_CODE_OPTIONS: RawDialCodeOption[];
  getCountryByCode: (code?: string | null) => RawCountryOption;
  detectCurrencyFromCountry: (code?: string | null, fallback?: string) => string;
  dialCodeForCountry: (code?: string | null, fallback?: string) => string;
};

export type CountryOption = RawCountryOption;
export type DialCodeOption = RawDialCodeOption;

export const COUNTRY_OPTIONS: CountryOption[] = geoCatalogApi.COUNTRY_OPTIONS;
export const DIAL_CODE_OPTIONS: DialCodeOption[] = geoCatalogApi.DIAL_CODE_OPTIONS;

export function countryByCode(code: string | null | undefined) {
  return geoCatalogApi.getCountryByCode(code);
}

export function currencyForCountry(code: string | null | undefined) {
  return geoCatalogApi.detectCurrencyFromCountry(code, "USD");
}

export function dialCodeForCountry(code: string | null | undefined) {
  return geoCatalogApi.dialCodeForCountry(code, "+1");
}
