"use client";

import { DIAL_CODE_OPTIONS } from "@/lib/geo";

type Props = {
  label: string;
  countryCode: string;
  dialCode: string;
  phone: string;
  placeholder?: string;
  disabled?: boolean;
  helperText?: string;
  onCountryChange: (next: { countryCode: string; dialCode: string }) => void;
  onPhoneChange: (value: string) => void;
};

export default function PhoneNumberField({
  label,
  countryCode,
  dialCode,
  phone,
  placeholder = "Phone number",
  disabled = false,
  helperText,
  onCountryChange,
  onPhoneChange,
}: Props) {
  const selectedValue = `${countryCode}:${dialCode}`;

  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex min-h-14 w-full items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <select
          className="w-[45%] min-w-[132px] border-0 border-r border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-950 focus:ring-0 sm:w-[220px]"
          value={selectedValue}
          disabled={disabled}
          onChange={(event) => {
            const [nextCountryCode, nextDialCode] = event.target.value.split(":");
            onCountryChange({ countryCode: nextCountryCode, dialCode: nextDialCode });
          }}
        >
          {DIAL_CODE_OPTIONS.map((item) => (
            <option key={`${item.countryCode}:${item.dialCode}`} value={`${item.countryCode}:${item.dialCode}`}>
              {item.countryCode} {item.dialCode}
            </option>
          ))}
        </select>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          disabled={disabled}
          className="min-w-0 flex-1 border-0 bg-white px-4 py-3 text-sm font-medium text-slate-950 outline-none placeholder:text-slate-500"
          placeholder={placeholder}
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
        />
      </div>
      {helperText ? <p className="text-xs font-medium text-slate-600">{helperText}</p> : null}
    </label>
  );
}
