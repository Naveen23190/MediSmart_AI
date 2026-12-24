import React, { useEffect, useState } from 'react'
import PatientView from './views/PatientView.jsx'
import DoctorView from './views/DoctorView.jsx'
import { api } from './api.js'
import { onImgError } from './utils.js'

function RoleSwitcher({ role, onChange }) {
  const options = [
    { key: 'patient', label: 'Patient View', icon: '🧑‍⚕️' },
    { key: 'doctor', label: 'Doctor View', icon: '🩺' }
  ]

  return (
    <div
      role="tablist"
      aria-label="Switch role"
      className="perspective relative flex rounded-2xl border border-white/40 bg-white/50 p-1 shadow-3d backdrop-blur"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 shadow-3d transition-transform duration-300 ease-out ${
          role === 'doctor' ? 'translate-x-[calc(100%+0.5rem)]' : 'translate-x-0'
        }`}
      />
      {options.map((opt) => {
        const active = role === opt.key
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.key)}
            className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors sm:text-base ${
              active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span aria-hidden="true">{opt.icon}</span>
            <span className="whitespace-nowrap">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default function App() {
  const [role, setRole] = useState('patient')
  const [hospital, setHospital] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const h = await api.getHospital()
        if (!cancelled) setHospital(h || null)
      } catch {
        /* branding is optional - fall back to the default labels */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Animated gradient / blob background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 animated-gradient opacity-[0.14]" />
        <div className="absolute -left-24 -top-24 h-72 w-72 animate-blob rounded-full bg-teal-400/40 blur-3xl" />
        <div className="absolute right-[-6rem] top-10 h-80 w-80 animate-blob rounded-full bg-cyan-400/40 blur-3xl [animation-delay:2s]" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 animate-blob rounded-full bg-sky-400/30 blur-3xl [animation-delay:4s]" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-white/60" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 shadow-3d ring-1 ring-white/50">
              <img
                src="/images/logo.png"
                alt="MediSmart AI logo"
                className="h-full w-full object-cover"
                onError={onImgError}
              />
            </span>
            <div className="leading-tight">
              <h1 className="font-display text-xl font-extrabold tracking-tight text-gradient sm:text-2xl">
                MediSmart AI
              </h1>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                {hospital?.name || 'Smart Hospital Token & AI Health Assistant'}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto sm:min-w-[280px]">
            <RoleSwitcher role={role} onChange={setRole} />
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:py-8">
        {role === 'patient' ? <PatientView hospital={hospital} /> : <DoctorView />}
      </main>

      <footer className="border-t border-white/40 bg-white/50 py-5 text-center text-xs text-slate-500 backdrop-blur">
        <p>MediSmart AI · AI summarises only. It does not diagnose. Always consult a doctor.</p>
      </footer>
    </div>
  )
}
