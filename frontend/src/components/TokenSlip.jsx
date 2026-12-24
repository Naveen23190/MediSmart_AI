import React from 'react'
import { inr, fmtDate, fmtDateTime } from '../utils.js'
import StatusChip from './StatusChip.jsx'

/** Deterministic barcode-like strip built from the token number. */
function Barcode({ value }) {
  const seed = String(value ?? '0')
  const bars = []
  for (let i = 0; i < 46; i++) {
    const code = seed.charCodeAt(i % seed.length)
    bars.push(((code >> (i % 5)) % 3) + 1)
  }
  return (
    <div className="flex h-9 items-stretch gap-[2px] overflow-hidden" aria-hidden="true">
      {bars.map((w, i) => (
        <span
          key={i}
          className="block bg-slate-900"
          style={{ width: `${w}px`, height: i % 7 === 0 ? '100%' : '86%' }}
        />
      ))}
    </div>
  )
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-[3px] text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right font-semibold text-slate-800 ${mono ? 'tabular-nums' : ''}`}>
        {value === null || value === undefined || value === '' ? '—' : value}
      </span>
    </div>
  )
}

/**
 * A real-world OPD token slip: hospital header, a prominent token number,
 * patient and doctor details, and the "carry this slip" instructions.
 */
export default function TokenSlip({ token, hospital }) {
  if (!token) return null

  const datePart = String(token.appointmentDate || '').replace(/-/g, '')
  const slipNo = `TKN-${datePart}-${String(token.tokenNo ?? 0).padStart(4, '0')}`

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-3d-lg">
      <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
          OPD Token Slip
        </span>
        <button
          type="button"
          onClick={() => window.print()}
          className="press-3d rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 shadow-3d transition hover:bg-teal-50"
        >
          🖨️ Print slip
        </button>
      </div>

      <div className="printable bg-white p-5">
        {/* Hospital header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-teal-600 pb-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 text-lg font-black text-white shadow-3d">
              M
            </span>
            <div className="leading-tight">
              <p className="font-display text-base font-extrabold text-slate-900">
                {hospital?.name || 'MediSmart Hospital'}
              </p>
              <p className="mt-0.5 max-w-[240px] text-[11px] leading-snug text-slate-500">
                {hospital?.address}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right text-[11px] leading-snug text-slate-500">
            <p>{hospital?.phone}</p>
            <p>{hospital?.email}</p>
          </div>
        </div>

        {/* Title + token number */}
        <p className="mt-3 text-center text-[11px] font-bold uppercase tracking-[0.35em] text-slate-400">
          Out Patient Department · Token
        </p>
        <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-gradient-to-br from-teal-50 to-cyan-50 p-3 ring-1 ring-teal-100">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">
              Your Token No.
            </p>
            <p className="font-display text-5xl font-black leading-none text-teal-700 tabular-nums">
              {token.tokenNo}
            </p>
          </div>
          <div className="text-right text-[11px] leading-snug text-slate-600">
            <p>
              Slip No:{' '}
              <span className="font-semibold text-slate-800 tabular-nums">{slipNo}</span>
            </p>
            <p>
              Date: <span className="font-semibold text-slate-800">{fmtDate(token.appointmentDate)}</span>
            </p>
            <p>
              Booked:{' '}
              <span className="font-semibold text-slate-800">{fmtDateTime(token.bookedAt)}</span>
            </p>
          </div>
        </div>

        {/* Patient + doctor */}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Patient
            </p>
            <Row label="Name" value={token.patientName} />
            <Row
              label="Age / Gender"
              value={`${token.patientAge ?? '—'} yrs · ${token.patientGender || '—'}`}
            />
            <Row label="Mobile" value={token.patientPhone} mono />
            <Row label="Patient ID" value={`P-${String(token.patientId ?? 0).padStart(4, '0')}`} mono />
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Consultation
            </p>
            <Row label="Doctor" value={token.doctorName} />
            <Row label="Department" value={token.doctorSpecialization} />
            <Row label="Room / OPD" value={token.doctorRoom} />
            <Row label="Consultation Fee" value={token.doctorFee != null ? inr(token.doctorFee) : '—'} mono />
          </div>
        </div>

        {/* Live queue position */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Now Serving
            </p>
            <p className="font-display text-xl font-extrabold text-slate-800 tabular-nums">
              {token.currentToken ?? 0}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Ahead of You
            </p>
            <p className="font-display text-xl font-extrabold text-slate-800 tabular-nums">
              {token.position ?? 0}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Approx. Wait
            </p>
            <p className="font-display text-xl font-extrabold text-slate-800 tabular-nums">
              {token.etaMinutes ?? 0}
              <span className="ml-1 text-xs font-bold">min</span>
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center">
          <StatusChip status={token.status} />
        </div>

        {/* Perforation */}
        <div className="my-4 border-t border-dashed border-slate-300" />

        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] leading-snug text-slate-500">
              Please carry this slip and arrive <strong>10 minutes</strong> before your turn. Track your
              live position from home in the MediSmart app.
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Emergency: {hospital?.emergencyPhone || '—'}
            </p>
          </div>
          <Barcode value={`${slipNo}`} />
        </div>
      </div>
    </div>
  )
}
