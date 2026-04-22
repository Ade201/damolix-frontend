"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { COUNTRY_OPTIONS } from "@/lib/geo";

type Props = {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  helperText?: string;
  className?: string;
};

export default function CountrySelect({
  label,
  value,
  onChange,
  disabled = false,
  helperText,
  className = "",
}: Props) {
  const [query, setQuery] = useState("");

  const filteredCountries = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter((country) =>
      [country.label, country.native, country.code, country.dialCode, country.currency]
        .filter(Boolean)
        .some((item) => String(item).toLowerCase().includes(term)),
    );
  }, [query]);

  return (
    <label className={`grid gap-2 ${className}`.trim()}>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <Search className="h-4 w-4 text-slate-500" />
        <input
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          placeholder="Search country, ISO, dial code, or currency"
        />
      </div>
      <select
        className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {filteredCountries.map((country) => (
          <option key={country.code} value={country.code}>
            {country.label} ({country.code}) {country.dialCode ? `${country.dialCode} ` : ""}{country.currency}
          </option>
        ))}
      </select>
      {helperText ? <p className="text-xs text-slate-500">{helperText}</p> : null}
    </label>
  );
}
