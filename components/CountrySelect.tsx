"use client";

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
  return (
    <label className={`grid gap-2 ${className}`.trim()}>
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <select
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {COUNTRY_OPTIONS.map((country) => (
          <option key={country.code} value={country.code}>
            {country.label} ({country.code}) {country.dialCode ? `${country.dialCode} ` : ""}{country.currency}
          </option>
        ))}
      </select>
      {helperText ? <p className="text-xs font-medium text-slate-600">{helperText}</p> : null}
    </label>
  );
}
