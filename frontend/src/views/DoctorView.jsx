import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import Card3D from '../components/Card3D.jsx'
import StatCard from '../components/StatCard.jsx'
import StatusChip from '../components/StatusChip.jsx'
import TokenBadge from '../components/TokenBadge.jsx'
import Spinner from '../components/Spinner.jsx'
import Disclaimer from '../components/Disclaimer.jsx'
import Toast, { useToast } from '../components/Toast.jsx'
import { normStatus, onImgError } from '../utils.js'

function EmptyState({ icon = '📭', title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-10 text-center">
      <span className="text-3xl" aria-hidden="true">
        {icon}
      </span>
      <p className="font-semibold text-slate-700">{title}</p>
      {subtitle ? <p className="text-sm text-slate-500">{subtitle}</p> : null}
    </div>
  )
}

export default function DoctorView() {
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [queue, setQueue] = useState(null)
  const [loadingQueue, setLoadingQueue] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const { toast, showToast, hideToast } = useToast()

  // load doctors
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoadingDoctors(true)
      try {
        const data = await api.getDoctors()
        if (!cancelled) {
          const list = Array.isArray(data) ? data : []
          setDoctors(list)
          if (list.length) setDoctorId(String(list[0].id))
        }
      } catch (err) {
        if (!cancelled) showToast(err.message || 'Could not load doctors.', 'error')
      } finally {
        if (!cancelled) setLoadingDoctors(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [showToast])

  // poll the selected doctor's queue every 8s
  useEffect(() => {
    if (!doctorId) {
      setQueue(null)
      return undefined
    }
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.getTodayQueue(doctorId)
        if (!cancelled) setQueue(data)
      } catch {
        /* keep last known queue on polling error */
      } finally {
        if (!cancelled) setLoadingQueue(false)
      }
    }
    setLoadingQueue(true)
    load()
    const id = setInterval(load, 8000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [doctorId])

  const stats = useMemo(() => {
    const list = queue?.queue || []
    const inConsultation = list.filter(
      (a) => normStatus(a.status) === 'IN_CONSULTATION'
    ).length
    return {
      total: queue?.totalTokens ?? list.length,
      waiting: queue?.waitingCount ?? list.filter((a) => normStatus(a.status) === 'WAITING').length,
      inConsultation,
      done: queue?.doneCount ?? list.filter((a) => normStatus(a.status) === 'DONE').length
    }
  }, [queue])

  const currentPatient = useMemo(() => {
    const list = queue?.queue || []
    return list.find((a) => normStatus(a.status) === 'IN_CONSULTATION') || null
  }, [queue])

  const nextTarget = useMemo(() => {
    const list = queue?.queue || []
    return (
      list.find((a) => normStatus(a.status) === 'IN_CONSULTATION') ||
      list.find((a) => normStatus(a.status) === 'WAITING') ||
      null
    )
  }, [queue])

  const handleNext = async () => {
    if (!nextTarget) {
      showToast('No patient is waiting to be called.', 'warning')
      return
    }
    setAdvancing(true)
    try {
      const updated = await api.nextPatient(nextTarget.id)
      if (updated && Array.isArray(updated.queue)) {
        setQueue(updated)
      } else {
        const data = await api.getTodayQueue(doctorId)
        setQueue(data)
      }
      showToast('Called the next patient.', 'success')
    } catch (err) {
      showToast(err.message || 'Could not advance the queue.', 'error')
    } finally {
      setAdvancing(false)
    }
  }

  const selectedDoctor = doctors.find((d) => String(d.id) === String(doctorId))

  return (
    <div className="space-y-6">
      <Toast toast={toast} onClose={hideToast} />

      {/* Doctor selector */}
      <Card3D className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 shadow-3d ring-1 ring-white/50">
              <img
                src="/images/doctor-avatar.png"
                alt="Doctor avatar"
                className="h-full w-full object-cover"
                onError={onImgError}
              />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-800">Doctor Dashboard</h2>
              <p className="text-sm text-slate-500">
                {selectedDoctor ? selectedDoctor.specialization : 'Select a doctor to begin'}
              </p>
            </div>
          </div>

          <label className="block w-full sm:w-72">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Select doctor</span>
            <select
              className="w-full rounded-xl border border-white/50 bg-white/80 px-3.5 py-2.5 text-sm text-slate-800 shadow-3d-inset outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-300/60"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              disabled={loadingDoctors}
            >
              <option value="">{loadingDoctors ? 'Loading…' : 'Select doctor…'}</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.specialization}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card3D>

      {!doctorId ? (
        <EmptyState
          icon="🩺"
          title="No doctor selected"
          subtitle="Pick a doctor above to view today's queue."
        />
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <StatCard label="Total Tokens" value={stats.total} tone="teal" icon="🎟️" />
            <StatCard label="Waiting" value={stats.waiting} tone="amber" icon="⏳" />
            <StatCard
              label="In Consultation"
              value={stats.inConsultation}
              tone="blue"
              icon="🩺"
            />
            <StatCard label="Done" value={stats.done} tone="green" icon="✅" />
          </div>

          {/* Current patient hero */}
          <Card3D className="overflow-hidden p-0" hover={false}>
            <div className="grid gap-0 sm:grid-cols-5">
              <div className="relative col-span-full min-h-[180px] bg-gradient-to-br from-teal-100 via-cyan-100 to-sky-100 sm:col-span-2">
                <img
                  src="/images/doctor.png"
                  alt="Doctor consulting a patient"
                  className="h-full w-full object-cover"
                  onError={onImgError}
                />
              </div>

              <div className="col-span-full p-5 sm:col-span-3 sm:p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-800">Current Patient</h2>
                  <span className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                    <span className="h-2 w-2 animate-pulse-glow rounded-full bg-rose-500" />
                    IN ROOM
                  </span>
                </div>

                {loadingQueue && !queue ? (
                  <Spinner full label="Loading today's queue…" />
                ) : currentPatient ? (
                  <div aria-live="polite">
                    <div className="flex items-center gap-4">
                      <TokenBadge tokenNo={currentPatient.tokenNo} size="lg" label="Token" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-xl font-extrabold text-slate-800">
                          {currentPatient.patientName}
                        </p>
                        <p className="text-sm text-slate-500">
                          {currentPatient.patientAge ? `${currentPatient.patientAge}y` : 'Age —'} ·{' '}
                          {currentPatient.patientGender || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-2xl border border-white/50 bg-white/70 p-3 shadow-3d-inset">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Symptoms
                      </p>
                      <p className="mt-1 text-sm text-slate-700">
                        {currentPatient.symptoms || 'No symptoms noted.'}
                      </p>
                    </div>

                    <div className="mt-3 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-3 shadow-3d-inset">
                      <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                        🧠 AI Clinical Summary
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                        {currentPatient.aiSummary || 'No AI summary available.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon="🪑"
                    title="No patient in consultation"
                    subtitle="Press NEXT PATIENT to call the next person in the queue."
                  />
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  disabled={advancing || !nextTarget}
                  className="press-3d mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 px-5 py-4 font-display text-base font-extrabold uppercase tracking-wide text-white shadow-3d-lg transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {advancing ? <Spinner size="sm" /> : <span aria-hidden="true">➡️</span>}
                  {advancing ? 'Calling…' : 'Next Patient'}
                </button>
              </div>
            </div>
          </Card3D>

          <Disclaimer className="mx-auto max-w-3xl" />

          {/* Today's queue */}
          <Card3D className="p-5" hover={false}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-800">Today's Queue</h3>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                <span className="h-2 w-2 animate-pulse-glow rounded-full bg-emerald-500" />
                LIVE
              </span>
            </div>

            {loadingQueue && !queue ? (
              <Spinner full label="Loading queue…" />
            ) : !queue || (queue.queue || []).length === 0 ? (
              <EmptyState
                icon="📭"
                title="No tokens yet today"
                subtitle="Booked tokens will appear here automatically."
              />
            ) : (
              <ul className="space-y-2.5" aria-live="polite">
                {queue.queue.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/70 p-3 shadow-3d-inset transition hover:bg-white/90"
                  >
                    <TokenBadge tokenNo={a.tokenNo} size="sm" label="" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {a.patientName}
                        {a.patientAge ? (
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            {a.patientAge}y
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {a.symptoms || 'No symptoms noted'}
                      </p>
                    </div>
                    <StatusChip status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card3D>
        </>
      )}
    </div>
  )
}
