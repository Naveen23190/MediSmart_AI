// Small shared helpers used across views/components.

/** Format a number as Indian Rupees, e.g. 1234 -> ₹1,234 */
export function inr(value, { decimals = 0 } = {}) {
  const n = Number(value)
  const safe = Number.isFinite(n) ? n : 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(safe)
}

/**
 * Graceful image fallback: hide the broken image so the parent's
 * gradient background shows through instead.
 */
export function onImgError(e) {
  const el = e.currentTarget
  el.onerror = null
  el.style.opacity = '0'
  el.setAttribute('aria-hidden', 'true')
}

/** Status helper -> normalized uppercase string */
export function normStatus(status) {
  return String(status || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_')
}

/** 2026-12-24 -> "24 Dec 2026" (date-only strings are parsed as local). */
export function fmtDate(value) {
  if (!value) return '—'
  const s = String(value)
  const d = s.length === 10 ? new Date(`${s}T00:00:00`) : new Date(s)
  if (Number.isNaN(d.getTime())) return s
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** ISO date-time -> "02:53 PM" */
export function fmtTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

/** ISO date-time -> "24 Dec 2026, 02:53 PM" */
export function fmtDateTime(value) {
  if (!value) return '—'
  return `${fmtDate(value)}, ${fmtTime(value)}`
}
