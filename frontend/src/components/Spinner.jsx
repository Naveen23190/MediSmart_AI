import React from 'react'

/**
 * Spinner - small loading indicator.
 * Props: size (sm|md|lg), label, className, full (center in a block)
 */
const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-10 w-10 border-[3px]'
}

export default function Spinner({ size = 'md', label, className = '', full = false }) {
  const dim = SIZES[size] || SIZES.md

  const spinner = (
    <span
      className={`inline-block ${dim} animate-spin rounded-full border-cyan-200 border-t-teal-600 ${className}`}
      role="status"
      aria-label={label || 'Loading'}
    />
  )

  if (full) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 py-8 text-slate-500">
        {spinner}
        {label ? <span className="text-sm">{label}</span> : null}
      </div>
    )
  }

  return (
    <span className="inline-flex items-center gap-2">
      {spinner}
      {label ? <span className="text-sm text-slate-500">{label}</span> : null}
    </span>
  )
}
