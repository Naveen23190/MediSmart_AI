import React from 'react'

/**
 * TokenBadge - big 3D token number badge.
 * Props: tokenNo, size (sm|md|lg), label
 */
const SIZES = {
  sm: 'h-10 w-10 text-base',
  md: 'h-14 w-14 text-xl',
  lg: 'h-20 w-20 text-3xl'
}

export default function TokenBadge({ tokenNo, size = 'md', label = 'Token', className = '' }) {
  const dim = SIZES[size] || SIZES.md
  const display = tokenNo === null || tokenNo === undefined ? '—' : tokenNo

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        className={`grid ${dim} place-items-center rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 font-display font-extrabold text-white shadow-3d ring-1 ring-white/50`}
        aria-label={`${label} number ${display}`}
      >
        {display}
      </div>
      {label ? (
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
      ) : null}
    </div>
  )
}
