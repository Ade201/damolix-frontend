"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

type ToastTone = "success" | "error" | "info";

type ToastItem = {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string | null;
  actionLabel?: string | null;
  onAction?: (() => void) | null;
};

type ToastApi = {
  showToast: (input: {
    tone?: ToastTone;
    title: string;
    description?: string | null;
    actionLabel?: string | null;
    onAction?: (() => void) | null;
  }) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

function toneClasses(tone: ToastTone) {
  if (tone === "success") {
    return {
      wrapper: "border-emerald-300 bg-emerald-50/95 text-emerald-950 shadow-[0_18px_48px_rgba(6,78,59,0.18)]",
      icon: "text-emerald-800",
      Icon: CheckCircle2,
    };
  }

  if (tone === "error") {
    return {
      wrapper: "border-rose-300 bg-rose-50/95 text-rose-950 shadow-[0_18px_48px_rgba(136,19,55,0.16)]",
      icon: "text-rose-800",
      Icon: TriangleAlert,
    };
  }

  return {
    wrapper: "border-sky-300 bg-sky-50/95 text-sky-950 shadow-[0_18px_48px_rgba(12,74,110,0.16)]",
    icon: "text-sky-800",
    Icon: Info,
  };
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(({
    tone = "info",
    title,
    description = null,
    actionLabel = null,
    onAction = null,
  }: {
    tone?: ToastTone;
    title: string;
    description?: string | null;
    actionLabel?: string | null;
    onAction?: (() => void) | null;
  }) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, tone, title, description, actionLabel, onAction }].slice(-4));
    window.setTimeout(() => dismissToast(id), 4200);
  }, [dismissToast]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex justify-center px-4">
        <div className="flex w-full max-w-md flex-col gap-3">
          {toasts.map((toast) => {
            const { wrapper, icon, Icon } = toneClasses(toast.tone);
            return (
              <div
                key={toast.id}
                className={`pointer-events-auto rounded-[1.4rem] border px-4 py-3 shadow-[0_18px_45px_rgba(15,23,42,0.16)] backdrop-blur ${wrapper}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${icon}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{toast.title}</p>
                    {toast.description ? <p className="mt-1 text-sm opacity-95">{toast.description}</p> : null}
                    {toast.actionLabel && toast.onAction ? (
                      <button
                        type="button"
                        onClick={() => {
                          toast.onAction?.();
                          dismissToast(toast.id);
                        }}
                        className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                      >
                        {toast.actionLabel}
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    className="rounded-full p-1 opacity-75 transition hover:opacity-100"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
