import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function openNativePicker(e: { currentTarget: HTMLInputElement }) {
  const el = e.currentTarget
  if (typeof el.showPicker !== 'function' || el.disabled) return
  try { el.showPicker() } catch { return }
}
