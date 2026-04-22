"use client";

import { useMemo } from "react";
import { DIAL_CODE_OPTIONS } from "@/lib/geo";

type Props = {
  label: string;
  value: string;
  selectedCountryCode?: string;
  onChange: (nextValue: { dialCode: string; countryCode: string }) => void;
  disabled?: boolean;
};

export default function DialCodeSelect({ label, value, selectedCountryCode, onChange, disabled = false }: Props) {
  const selectedValue = useMemo(() => {
    const exactMatch = DIAL_CODE_OPTIONS.find((item) => item.countryCode === selectedCountryCode && item.dialCode === value);
    if (exactMatch) return `${exactMatch.countryCode}:${exactMatch.dialCode}`;
    const fallback = DIAL_CODE_OPTIONS.find((item) => item.dialCode === value) || DIAL_CODE_OPTIONS.find((item) => item.countryCode === selectedCountryCode);
    return fallback ? `${fallback.countryCode}:${fallback.dialCode}` : "";
  }, [selectedCountryCode, value]);

  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <select
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950"
        value={selectedValue}
        disabled={disabled}
        onChange={(event) => {
          const [countryCode, dialCode] = event.target.value.split(":");
          onChange({ countryCode, dialCode });
        }}
      >
        {DIAL_CODE_OPTIONS.map((item) => (
          <option key={`${item.dialCode}-${item.countryCode}`} value={`${item.countryCode}:${item.dialCode}`}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
