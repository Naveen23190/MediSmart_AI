import React from 'react'

/**
 * Disclaimer - prominent AI disclaimer banner.
 * Props: text (optional override), className
 */
export default function Disclaimer({
  text = 'AI summarises only. It does not diagnose. Always consult a doctor.',
  className = ''
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-amber-900 shadow-3d-inset ${className}`}
      role="note"
    >
      <span className="mt-0.5 text-lg" aria-hidden="true">
        ⚠️
      </span>
      <p className="text-sm font-medium leading-snug">{text}</p>
    </div>
  )
}
