"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { DIAL_CODE_OPTIONS } from "@/lib/geo";

type Props = {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
};

export default function DialCodeSelect({ label, value, onChange, disabled = false }: Props) {
  const [query, setQuery] = useState("");

  const filteredOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return DIAL_CODE_OPTIONS;
    return DIAL_CODE_OPTIONS.filter((item) => item.label.toLowerCase().includes(term) || item.dialCode.toLowerCase().includes(term));
  }, [query]);

  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <Search className="h-4 w-4 text-slate-500" />
        <input
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          placeholder="Search dial code"
        />
      </div>
      <select
        className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {filteredOptions.map((item) => (
          <option key={`${item.dialCode}-${item.countryCode}`} value={item.dialCode}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
