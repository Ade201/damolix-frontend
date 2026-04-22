"use strict";

const { countries } = require("countries-list");

function normalizeCountryCode(value) {
  return String(value || "").trim().toUpperCase();
}

const COUNTRY_OPTIONS = Object.entries(countries)
  .map(([code, country]) => {
    const dialCodes = Array.isArray(country.phone)
      ? country.phone
          .map((value) => String(value || "").trim())
          .filter(Boolean)
          .map((value) => (value.startsWith("+") ? value : `+${value}`))
      : [];
    const currencies = Array.isArray(country.currency)
      ? country.currency
          .map((value) => String(value || "").trim().toUpperCase())
          .filter(Boolean)
      : [];

    return {
      code,
      label: String(country.name || code).trim(),
      native: String(country.native || country.name || code).trim(),
      dialCode: dialCodes[0] || "",
      dialCodes,
      currency: currencies[0] || "USD",
      currencies,
      continent: country.continent || null,
      capital: country.capital || null,
      languages: Array.isArray(country.languages) ? country.languages : [],
    };
  })
  .sort((left, right) => left.label.localeCompare(right.label));

const COUNTRY_INDEX = new Map(COUNTRY_OPTIONS.map((country) => [country.code, country]));

function getCountryByCode(code) {
  return COUNTRY_INDEX.get(normalizeCountryCode(code)) || COUNTRY_INDEX.get("US") || COUNTRY_OPTIONS[0];
}

function detectCurrencyFromCountry(countryCode, fallback = "USD") {
  return getCountryByCode(countryCode)?.currency || fallback;
}

function dialCodeForCountry(countryCode, fallback = "+1") {
  return getCountryByCode(countryCode)?.dialCode || fallback;
}

function getDialCodeOptions() {
  const unique = new Map();
  COUNTRY_OPTIONS.forEach((country) => {
    country.dialCodes.forEach((dialCode) => {
      if (!unique.has(dialCode)) {
        unique.set(dialCode, {
          dialCode,
          label: `${dialCode} (${country.label})`,
          countryCode: country.code,
        });
      }
    });
  });

  return Array.from(unique.values()).sort((left, right) => left.dialCode.localeCompare(right.dialCode));
}

module.exports = {
  COUNTRY_OPTIONS,
  getCountryByCode,
  detectCurrencyFromCountry,
  dialCodeForCountry,
  DIAL_CODE_OPTIONS: getDialCodeOptions(),
};
