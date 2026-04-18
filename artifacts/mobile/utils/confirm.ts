// Backwards-compatible wrapper around the in-app ConfirmDialog.
// New code should use `useConfirm()` directly from components/ConfirmDialog.
import type { ConfirmOptions } from "@/components/ConfirmDialog";

let runtimeConfirm: ((opts: ConfirmOptions) => Promise<boolean>) | null = null;

export function registerConfirm(fn: (opts: ConfirmOptions) => Promise<boolean>) {
  runtimeConfirm = fn;
}

export function confirm(opts: ConfirmOptions): Promise<boolean> {
  if (runtimeConfirm) return runtimeConfirm(opts);
  // Fallback if provider hasn't mounted yet — refuse the action to be safe.
  console.warn("[confirm] provider not ready, refusing action:", opts.title);
  return Promise.resolve(false);
}
