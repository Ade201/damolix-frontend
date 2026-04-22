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
import geoCatalogModule from "@/shared/geoCatalog";
const geoCatalog = geoCatalogModule as {
  COUNTRY_OPTIONS: RawCountryOption[];
  DIAL_CODE_OPTIONS: RawDialCodeOption[];
  getCountryByCode: (code?: string | null) => RawCountryOption;
  detectCurrencyFromCountry: (code?: string | null, fallback?: string) => string;
  dialCodeForCountry: (code?: string | null, fallback?: string) => string;
};

export type CountryOption = RawCountryOption;
export type DialCodeOption = RawDialCodeOption;

export const COUNTRY_OPTIONS: CountryOption[] = geoCatalog.COUNTRY_OPTIONS;
export const DIAL_CODE_OPTIONS: DialCodeOption[] = geoCatalog.DIAL_CODE_OPTIONS;

export function countryByCode(code: string | null | undefined) {
  return geoCatalog.getCountryByCode(code);
}

export function currencyForCountry(code: string | null | undefined) {
  return geoCatalog.detectCurrencyFromCountry(code, "USD");
}

export function dialCodeForCountry(code: string | null | undefined) {
  return geoCatalog.dialCodeForCountry(code, "+1");
}
