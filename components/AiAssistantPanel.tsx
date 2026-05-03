"use client";

import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  leadName: string;
  openers: string[];
  intentScore?: number | null;
};

export default function AiAssistantPanel({
  open,
  onClose,
  leadName,
  openers,
  intentScore,
}: Props) {
  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 transition-opacity z-40 ${
          open ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {/* Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-[420px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <p className="text-lg font-semibold">
              AI Assistant
            </p>
            <p className="text-xs text-slate-500">
              Suggestions for {leadName}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg border p-2"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto h-full">
          <div>
            <p className="text-sm font-semibold text-slate-700">
              Intent score
            </p>

            <p className="text-3xl font-black text-slate-900 mt-2">
              {intentScore ?? "—"}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700">
              Smart openers
            </p>

            <div className="mt-3 space-y-2">
              {openers.length ? (
                openers.map((item) => (
                  <div
                    key={item}
                    className="rounded-xl bg-slate-50 p-3 text-sm"
                  >
                    {item}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  No suggestions yet
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}