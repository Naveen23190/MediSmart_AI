import React from 'react'

/**
 * StatCard - compact stat tile used on the doctor dashboard.
 * Props: label, value, tone (teal|amber|blue|green), icon (node/emoji)
 */
const TONES = {
  teal: 'from-teal-500 to-cyan-500',
  amber: 'from-amber-500 to-orange-500',
  blue: 'from-sky-500 to-blue-600',
  green: 'from-emerald-500 to-teal-600',
  slate: 'from-slate-500 to-slate-700'
}

export default function StatCard({ label, value, tone = 'teal', icon }) {
  const gradient = TONES[tone] || TONES.teal

  return (
    <div className="card-3d glass relative overflow-hidden rounded-2xl border border-white/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-slate-800 tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${gradient} text-lg text-white shadow-3d`}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
      <span
        className={`pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full bg-gradient-to-br ${gradient} opacity-10 blur-xl`}
      />
    </div>
  )
}
