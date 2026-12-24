import React from 'react'

/**
 * StatusChip - colour-coded appointment status pill.
 * WAITING = amber, IN_CONSULTATION = blue, DONE = green.
 */
const STATUS_STYLES = {
  WAITING: 'bg-amber-100 text-amber-800 border-amber-300',
  IN_CONSULTATION: 'bg-sky-100 text-sky-800 border-sky-300',
  BLUE: 'bg-sky-100 text-sky-800 border-sky-300',
  DONE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-300'
}

const dotStyles = {
  WAITING: 'bg-amber-500',
  IN_CONSULTATION: 'bg-sky-500',
  BLUE: 'bg-sky-500',
  DONE: 'bg-emerald-500',
  COMPLETED: 'bg-emerald-500'
}

function normalize(status) {
  return String(status || '').trim().toUpperCase().replace(/\s+/g, '_')
}

function prettify(status) {
  const s = normalize(status)
  if (s === 'IN_CONSULTATION') return 'In Consultation'
  if (!s) return 'Unknown'
  return s.charAt(0) + s.slice(1).toLowerCase()
}

export default function StatusChip({ status, className = '' }) {
  const key = normalize(status)
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-300'
  const dot = dotStyles[key] || 'bg-slate-400'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {prettify(status)}
    </span>
  )
}
