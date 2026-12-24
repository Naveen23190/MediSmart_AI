import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import Card3D from '../components/Card3D.jsx'
import Spinner from '../components/Spinner.jsx'
import StatusChip from '../components/StatusChip.jsx'
import TokenBadge from '../components/TokenBadge.jsx'
import TokenSlip from '../components/TokenSlip.jsx'
import TaxInvoice from '../components/TaxInvoice.jsx'
import Disclaimer from '../components/Disclaimer.jsx'
import Toast, { useToast } from '../components/Toast.jsx'
import { inr, normStatus, onImgError } from '../utils.js'

const TABS = [
  { key: 'book', label: 'Book Token', icon: '🎟️' },
  { key: 'queue', label: 'My Queue', icon: '📋' },
  { key: 'symptom', label: 'AI Symptom Checker', icon: '🧠' },
  { key: 'report', label: 'Report Reader', icon: '🧾' },
  { key: 'billing', label: 'Billing & Reminders', icon: '💊' }
]

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  )
}

const inputCls =
  'w-full rounded-xl border border-white/50 bg-white/80 px-3.5 py-2.5 text-sm text-slate-800 shadow-3d-inset outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-300/60'
const selectCls = `${inputCls} appearance-none bg-[length:16px] bg-no-repeat`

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

/* ------------------------------------------------------------------ */
/* Book Token                                                          */
/* ------------------------------------------------------------------ */
function BookToken({ doctors, patients, hospital, showToast }) {
  const [doctorId, setDoctorId] = useState('')
  const [patientId, setPatientId] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [loading, setLoading] = useState(false)
  const [token, setToken] = useState(null)

  const selectedDoctor = doctors.find((d) => String(d.id) === String(doctorId))

  const submit = async (e) => {
    e.preventDefault()
    if (!doctorId || !patientId || !symptoms.trim()) {
      showToast('Please choose a doctor, a patient and describe symptoms.', 'warning')
      return
    }
    setLoading(true)
    setToken(null)
    try {
      const res = await api.bookAppointment({
        patientId: Number(patientId),
        doctorId: Number(doctorId),
        symptoms: symptoms.trim()
      })
      setToken(res)
      showToast('Token booked successfully!', 'success')
    } catch (err) {
      showToast(err.message || 'Could not book the token.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <Card3D className="p-5 sm:p-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 shadow-3d">
                <img
                  src="/images/doctor-avatar.png"
                  alt=""
                  className="h-full w-full object-cover"
                  onError={onImgError}
                />
              </span>
              <h2 className="font-display text-lg font-bold text-slate-800">Book a Token</h2>
            </div>

            <Field label="Choose a doctor">
              <select
                className={selectCls}
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">Select doctor…</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id} disabled={d.available === false}>
                    {d.name} · {d.specialization} · {inr(d.fee)}
                    {d.available === false ? ' (unavailable)' : ''}
                  </option>
                ))}
              </select>
            </Field>

            {selectedDoctor ? (
              <p className="text-xs text-slate-500">
                Consultation fee:{' '}
                <span className="font-semibold text-teal-700">{inr(selectedDoctor.fee)}</span>
              </p>
            ) : null}

            <Field label="Choose a patient">
              <select
                className={selectCls}
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                required
              >
                <option value="">Select patient…</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.age ? `${p.age}y` : '—'} · {p.gender || '—'}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Describe your symptoms">
              <textarea
                className={`${inputCls} min-h-[110px] resize-y`}
                placeholder="e.g. Fever 101F for 2 days, Cough, Headache"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                required
              />
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="press-3d flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 px-5 py-3.5 font-display text-base font-bold text-white shadow-3d-lg transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Spinner size="sm" /> : <span aria-hidden="true">🎟️</span>}
              {loading ? 'Booking…' : 'Book Token'}
            </button>
          </form>
        </Card3D>
      </div>

      <div className="lg:col-span-2">
        {token ? (
          <div className="space-y-3">
            <TokenSlip token={token} hospital={hospital} />
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem('medismart:lastToken', JSON.stringify(token))
                  showToast('Token saved to this device.', 'success')
                } catch {
                  showToast('Could not save the token.', 'error')
                }
              }}
              className="no-print press-3d w-full rounded-xl border border-teal-300 bg-white/80 px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-3d transition hover:bg-teal-50"
            >
              Save this token
            </button>
          </div>
        ) : (
          <Card3D className="overflow-hidden p-0">
            <div className="relative grid h-56 place-items-center bg-gradient-to-br from-teal-100 via-cyan-100 to-sky-100">
              <img
                src="/images/hero.png"
                alt="MediSmart AI illustration"
                className="h-full w-full object-cover"
                onError={onImgError}
              />
            </div>
            <div className="p-5">
              <h3 className="font-display font-bold text-slate-800">
                Your token will appear here
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Fill the form and book a token to get your number, doctor and estimated wait time.
              </p>
            </div>
          </Card3D>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* My Queue                                                            */
/* ------------------------------------------------------------------ */
function MyQueue({ patients, showToast }) {
  const [patientId, setPatientId] = useState('')
  const [appointments, setAppointments] = useState([])
  const [loadingAppts, setLoadingAppts] = useState(false)
  const [queue, setQueue] = useState(null)
  const [loadingQueue, setLoadingQueue] = useState(false)

  const activeAppt = useMemo(() => {
    if (!appointments.length) return null
    return appointments.find((a) => normStatus(a.status) !== 'DONE') || appointments[0]
  }, [appointments])

  const doctorId = activeAppt ? activeAppt.doctorId : null

  // load patient's appointments
  useEffect(() => {
    if (!patientId) {
      setAppointments([])
      setQueue(null)
      return undefined
    }
    let cancelled = false
    ;(async () => {
      setLoadingAppts(true)
      try {
        const data = await api.getPatientAppointments(patientId)
        if (!cancelled) setAppointments(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!cancelled) {
          showToast(err.message || 'Could not load appointments.', 'error')
          setAppointments([])
        }
      } finally {
        if (!cancelled) setLoadingAppts(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [patientId, showToast])

  // poll doctor's queue every 10s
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
    const id = setInterval(load, 10000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [doctorId])

  const live = useMemo(() => {
    if (!queue || !activeAppt) return null
    const currentToken = queue.currentToken ?? 0
    const yourToken = activeAppt.tokenNo ?? 0
    const inQueue = (queue.queue || []).find(
      (q) => String(q.id) === String(activeAppt.id)
    )
    const perPatient = queue.etaMinutesPerPatient ?? 10

    let eta = inQueue?.etaMinutes
    if (eta == null) {
      eta = Math.max(0, (yourToken - currentToken) * perPatient)
    }

    const totalTokens = queue.totalTokens || (queue.queue || []).length || 1
    const doneCount = queue.doneCount ?? 0
    const percent = Math.min(100, Math.round((doneCount / totalTokens) * 100))

    return {
      currentToken,
      yourToken,
      eta,
      percent,
      doctorName: queue.doctorName,
      status: activeAppt.status,
      isNext: yourToken === currentToken + 1
    }
  }, [queue, activeAppt])

  return (
    <div className="space-y-5">
      <Card3D className="p-5">
        <Field label="Select your patient profile">
          <select
            className={selectCls}
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            <option value="">Select patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.age ? `${p.age}y` : '—'}
              </option>
            ))}
          </select>
        </Field>
      </Card3D>

      {!patientId ? (
        <EmptyState
          icon="🧑‍⚕️"
          title="Select a patient"
          subtitle="Choose a patient to see their live queue status."
        />
      ) : loadingAppts ? (
        <Card3D className="p-5">
          <Spinner full label="Loading appointments…" />
        </Card3D>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon="📭"
          title="No appointments today"
          subtitle="Book a token first to see your live queue status."
        />
      ) : (
        <>
          {/* Live status card */}
          <Card3D className="overflow-hidden p-5" hover={false}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-800">Live Queue Status</h2>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                <span className="h-2 w-2 animate-pulse-glow rounded-full bg-emerald-500" />
                LIVE
              </span>
            </div>

            {loadingQueue && !queue ? (
              <Spinner full label="Syncing with the queue…" />
            ) : live ? (
              <div aria-live="polite" className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/50 bg-white/70 p-4 text-center shadow-3d-inset">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Current Token
                  </p>
                  <p className="font-display text-3xl font-extrabold text-slate-800 tabular-nums">
                    {live.currentToken}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/50 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 text-center shadow-3d-inset">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                    Your Token
                  </p>
                  <p className="font-display text-3xl font-extrabold text-teal-700 tabular-nums">
                    {live.yourToken}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/50 bg-white/70 p-4 text-center shadow-3d-inset">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Your turn in approx
                  </p>
                  <p className="font-display text-3xl font-extrabold text-slate-800 tabular-nums">
                    {live.eta} <span className="text-base font-bold">min</span>
                  </p>
                </div>

                <div className="sm:col-span-3">
                  {live.isNext && normStatus(live.status) !== 'DONE' ? (
                    <p className="mb-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
                      🔔 You're next! Please proceed to the consultation room.
                    </p>
                  ) : null}
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-500 transition-all duration-700"
                      style={{ width: `${live.percent}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>{live.doctorName || 'Your doctor'}</span>
                    <span>
                      {live.percent}% complete · you are token {live.yourToken}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState icon="⏳" title="Waiting for queue data…" />
            )}
          </Card3D>

          {/* Appointment list */}
          <PList appointments={appointments} />
        </>
      )}
    </div>
  )
}

function PList({ appointments }) {
  return (
    <Card3D className="p-5" hover={false}>
      <h3 className="mb-3 font-display font-bold text-slate-800">Today's Appointments</h3>
      <ul className="space-y-2.5">
        {appointments.map((a) => (
          <li
            key={a.id}
            className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/70 p-3 shadow-3d-inset"
          >
            <TokenBadge tokenNo={a.tokenNo} size="sm" label="" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {a.doctorName || 'Doctor'}
              </p>
              <p className="truncate text-xs text-slate-500">{a.symptoms || 'No symptoms noted'}</p>
            </div>
            <StatusChip status={a.status} />
          </li>
        ))}
      </ul>
    </Card3D>
  )
}

/* ------------------------------------------------------------------ */
/* AI Symptom Checker                                                  */
/* ------------------------------------------------------------------ */
function SymptomChecker({ showToast }) {
  const [symptoms, setSymptoms] = useState('')
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState('')

  const check = async (e) => {
    e.preventDefault()
    if (!symptoms.trim()) {
      showToast('Please describe your symptoms first.', 'warning')
      return
    }
    setLoading(true)
    setSummary('')
    try {
      const res = await api.symptomSummary(symptoms.trim())
      setSummary(res?.summary || '')
    } catch (err) {
      showToast(err.message || 'Could not summarise symptoms.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card3D className="p-5 sm:p-6">
        <form onSubmit={check} className="space-y-4">
          <Field
            label="Describe your symptoms"
            hint="Add duration and severity for a better summary."
          >
            <textarea
              className={`${inputCls} min-h-[120px] resize-y`}
              placeholder="e.g. Fever 101F for 2 days, Cough, Headache"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              required
            />
          </Field>
          <button
            type="submit"
            disabled={loading}
            className="press-3d flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 px-5 py-3.5 font-display font-bold text-white shadow-3d-lg transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-8"
          >
            {loading ? <Spinner size="sm" /> : <span aria-hidden="true">🧠</span>}
            {loading ? 'Analysing…' : 'Generate Summary'}
          </button>
        </form>
      </Card3D>

      <Disclaimer />

      {summary ? (
        <Card3D className="p-5 sm:p-6" hover={false}>
          <h2 className="mb-3 font-display text-lg font-bold text-gradient">
            Clinical Summary for Doctor
          </h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{summary}</p>
        </Card3D>
      ) : !loading ? (
        <EmptyState
          icon="🧠"
          title="No summary yet"
          subtitle="Describe your symptoms above and generate a clinical summary to share with your doctor."
        />
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Report Reader                                                       */
/* ------------------------------------------------------------------ */
function ReportReader({ patients, showToast }) {
  const [reportText, setReportText] = useState('')
  const [explanation, setExplanation] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [patientId, setPatientId] = useState('')
  const [reports, setReports] = useState([])
  const [loadingReports, setLoadingReports] = useState(false)

  const loadReports = useCallback(
    async (pid) => {
      if (!pid) {
        setReports([])
        return
      }
      setLoadingReports(true)
      try {
        const data = await api.getPatientReports(pid)
        setReports(Array.isArray(data) ? data : [])
      } catch (err) {
        showToast(err.message || 'Could not load reports.', 'error')
        setReports([])
      } finally {
        setLoadingReports(false)
      }
    },
    [showToast]
  )

  useEffect(() => {
    loadReports(patientId)
  }, [patientId, loadReports])

  const explain = async (e) => {
    e.preventDefault()
    if (!reportText.trim()) {
      showToast('Paste your report values first.', 'warning')
      return
    }
    setLoading(true)
    setExplanation('')
    try {
      const res = await api.explainReport(reportText.trim())
      setExplanation(res?.explanation || '')
    } catch (err) {
      showToast(err.message || 'Could not explain the report.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const save = async () => {
    if (!patientId) {
      showToast('Select a patient before saving.', 'warning')
      return
    }
    if (!reportText.trim()) {
      showToast('Nothing to save yet.', 'warning')
      return
    }
    setSaving(true)
    try {
      await api.saveReport({ patientId: Number(patientId), reportText: reportText.trim() })
      showToast('Report saved to your records.', 'success')
      await loadReports(patientId)
    } catch (err) {
      showToast(err.message || 'Could not save the report.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card3D className="p-5 sm:p-6">
        <form onSubmit={explain} className="space-y-4">
          <Field label="Paste report values">
            <textarea
              className={`${inputCls} min-h-[120px] resize-y`}
              placeholder="Hemoglobin 11.2, WBC 11000"
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              required
            />
          </Field>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="press-3d flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 px-6 py-3 font-display font-bold text-white shadow-3d-lg transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Spinner size="sm" /> : <span aria-hidden="true">🧾</span>}
              {loading ? 'Explaining…' : 'Explain Report'}
            </button>
            <div className="flex items-center gap-2">
              <select
                className={`${selectCls} w-auto min-w-[170px]`}
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                aria-label="Patient to save report for"
              >
                <option value="">Save for…</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="press-3d rounded-2xl border border-teal-300 bg-white/80 px-4 py-3 text-sm font-semibold text-teal-700 shadow-3d transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save to my records'}
              </button>
            </div>
          </div>
        </form>
      </Card3D>

      {explanation ? (
        <Card3D className="p-5 sm:p-6" hover={false}>
          <h2 className="mb-3 font-display text-lg font-bold text-gradient">Report Explanation</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{explanation}</p>
        </Card3D>
      ) : null}

      <Disclaimer />

      <Card3D className="p-5" hover={false}>
        <h3 className="mb-3 font-display font-bold text-slate-800">Previous Reports</h3>
        {!patientId ? (
          <p className="text-sm text-slate-500">Select a patient to see their saved reports.</p>
        ) : loadingReports ? (
          <Spinner full label="Loading reports…" />
        ) : reports.length === 0 ? (
          <EmptyState icon="🗂️" title="No saved reports yet" />
        ) : (
          <ul className="space-y-2.5">
            {reports.map((r) => (
              <li
                key={r.id}
                className="rounded-2xl border border-white/50 bg-white/70 p-3 shadow-3d-inset"
              >
                <p className="line-clamp-2 text-sm font-medium text-slate-700">{r.reportText}</p>
                {r.aiExplanation ? (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{r.aiExplanation}</p>
                ) : null}
                {r.createdAt ? (
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(r.createdAt).toLocaleString('en-IN')}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card3D>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Billing & Reminders                                                 */
/* ------------------------------------------------------------------ */
function Billing({ patients, hospital, showToast }) {
  const [patientId, setPatientId] = useState('')
  const [appointments, setAppointments] = useState([])
  const [loadingAppts, setLoadingAppts] = useState(false)
  const [appointmentId, setAppointmentId] = useState('')
  const [testCharge, setTestCharge] = useState('')
  const [bill, setBill] = useState(null)
  const [generating, setGenerating] = useState(false)

  const [reminders, setReminders] = useState([])
  const [loadingReminders, setLoadingReminders] = useState(false)
  const [savingReminder, setSavingReminder] = useState(false)
  const [reminderForm, setReminderForm] = useState({
    medicine: '',
    dosage: '',
    timeOfDay: 'Morning',
    instruction: 'After Food'
  })

  const doneAppointments = useMemo(
    () => appointments.filter((a) => normStatus(a.status) === 'DONE'),
    [appointments]
  )

  useEffect(() => {
    if (!patientId) {
      setAppointments([])
      setAppointmentId('')
      setBill(null)
      setReminders([])
      return undefined
    }
    let cancelled = false
    ;(async () => {
      setLoadingAppts(true)
      try {
        const data = await api.getPatientAppointments(patientId)
        if (!cancelled) setAppointments(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!cancelled) showToast(err.message || 'Could not load appointments.', 'error')
      } finally {
        if (!cancelled) setLoadingAppts(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [patientId, showToast])

  // load existing bill + reminders for the selected appointment
  useEffect(() => {
    if (!appointmentId) {
      setBill(null)
      setReminders([])
      return undefined
    }
    let cancelled = false
    ;(async () => {
      setLoadingReminders(true)
      try {
        const r = await api.getReminders(appointmentId)
        if (!cancelled) setReminders(Array.isArray(r) ? r : [])
      } catch {
        if (!cancelled) setReminders([])
      } finally {
        if (!cancelled) setLoadingReminders(false)
      }
    })()
    ;(async () => {
      try {
        const b = await api.getBillByAppointment(appointmentId)
        if (!cancelled) setBill(b || null)
      } catch {
        if (!cancelled) setBill(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [appointmentId])

  const generate = async (e) => {
    e.preventDefault()
    if (!appointmentId) {
      showToast('Select a completed appointment first.', 'warning')
      return
    }
    setGenerating(true)
    try {
      const res = await api.generateBill({
        appointmentId: Number(appointmentId),
        testCharge: Number(testCharge || 0)
      })
      setBill(res)
      showToast('Bill generated.', 'success')
    } catch (err) {
      showToast(err.message || 'Could not generate the bill.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const addReminder = async (e) => {
    e.preventDefault()
    if (!appointmentId) {
      showToast('Select an appointment first.', 'warning')
      return
    }
    if (!reminderForm.medicine.trim() || !reminderForm.dosage.trim()) {
      showToast('Enter the medicine and dosage.', 'warning')
      return
    }
    setSavingReminder(true)
    try {
      const created = await api.createReminder({
        appointmentId: Number(appointmentId),
        ...reminderForm,
        medicine: reminderForm.medicine.trim(),
        dosage: reminderForm.dosage.trim()
      })
      setReminders((prev) => [...prev, created])
      setReminderForm({ medicine: '', dosage: '', timeOfDay: 'Morning', instruction: 'After Food' })
      showToast('Reminder added.', 'success')
    } catch (err) {
      showToast(err.message || 'Could not add the reminder.', 'error')
    } finally {
      setSavingReminder(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card3D className="p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-slate-800">Billing & Reminders</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient">
            <select
              className={selectCls}
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              <option value="">Select patient…</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Completed appointment">
            <select
              className={selectCls}
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              disabled={!patientId || loadingAppts}
            >
              <option value="">
                {loadingAppts ? 'Loading…' : 'Select completed appointment…'}
              </option>
              {doneAppointments.map((a) => (
                <option key={a.id} value={a.id}>
                  Token {a.tokenNo} · {a.doctorName || 'Doctor'}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {patientId && !loadingAppts && doneAppointments.length === 0 ? (
          <p className="mt-2 text-sm text-amber-700">
            No completed appointments found for this patient.
          </p>
        ) : null}
      </Card3D>

      {/* Bill */}
      <Card3D className="p-5 sm:p-6" hover={false}>
        <form onSubmit={generate} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <Field label="Test charges (₹)">
              <input
                type="number"
                min="0"
                step="1"
                className={inputCls}
                placeholder="0"
                value={testCharge}
                onChange={(e) => setTestCharge(e.target.value)}
              />
            </Field>
          </div>
          <button
            type="submit"
            disabled={generating}
            className="press-3d flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 px-6 py-3 font-display font-bold text-white shadow-3d-lg transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating ? <Spinner size="sm" /> : <span aria-hidden="true">🧾</span>}
            {generating ? 'Generating…' : 'Generate Bill'}
          </button>
        </form>

        {bill ? (
          <div className="mt-5">
            <TaxInvoice bill={bill} hospital={hospital} />
          </div>
        ) : null}
      </Card3D>

      {/* Reminders */}
      <Card3D className="p-5 sm:p-6" hover={false}>
        <h3 className="mb-3 font-display font-bold text-slate-800">Medicine Reminders</h3>

        {loadingReminders ? (
          <Spinner full label="Loading reminders…" />
        ) : reminders.length === 0 ? (
          <p className="mb-4 text-sm text-slate-500">No reminders yet. Add one below.</p>
        ) : (
          <ul className="mb-4 space-y-2.5">
            {reminders.map((r) => (
              <li
                key={r.id}
                className="flex items-start gap-3 rounded-2xl border border-white/50 bg-white/70 p-3 shadow-3d-inset"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-3d">
                  💊
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">
                    {r.medicine} · {r.dosage}
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.timeOfDay} – {r.instruction}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={addReminder} className="grid gap-3 sm:grid-cols-2">
          <Field label="Medicine">
            <input
              className={inputCls}
              placeholder="Paracetamol"
              value={reminderForm.medicine}
              onChange={(e) => setReminderForm((f) => ({ ...f, medicine: e.target.value }))}
            />
          </Field>
          <Field label="Dosage">
            <input
              className={inputCls}
              placeholder="1 Tablet"
              value={reminderForm.dosage}
              onChange={(e) => setReminderForm((f) => ({ ...f, dosage: e.target.value }))}
            />
          </Field>
          <Field label="Time of day">
            <select
              className={selectCls}
              value={reminderForm.timeOfDay}
              onChange={(e) => setReminderForm((f) => ({ ...f, timeOfDay: e.target.value }))}
            >
              {['Morning', 'Afternoon', 'Evening', 'Night'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Instruction">
            <select
              className={selectCls}
              value={reminderForm.instruction}
              onChange={(e) => setReminderForm((f) => ({ ...f, instruction: e.target.value }))}
            >
              {['Before Food', 'After Food', 'With Food', 'Empty Stomach'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingReminder}
              className="press-3d rounded-2xl border border-teal-300 bg-white/80 px-5 py-3 text-sm font-semibold text-teal-700 shadow-3d transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingReminder ? 'Adding…' : '+ Add reminder'}
            </button>
          </div>
        </form>
      </Card3D>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Root                                                                */
/* ------------------------------------------------------------------ */
export default function PatientView({ hospital }) {
  const [tab, setTab] = useState('book')
  const [doctors, setDoctors] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const { toast, showToast, hideToast } = useToast()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [d, p] = await Promise.all([api.getDoctors(), api.getPatients()])
        if (!cancelled) {
          setDoctors(Array.isArray(d) ? d : [])
          setPatients(Array.isArray(p) ? p : [])
        }
      } catch (err) {
        if (!cancelled) showToast(err.message || 'Could not load data.', 'error')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [showToast])

  return (
    <div className="space-y-6">
      <Toast toast={toast} onClose={hideToast} />

      {/* Pill tabs */}
      <nav
        aria-label="Patient sections"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
      >
        {TABS.map((t) => {
          const active = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={active ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-gradient-to-br from-teal-500 via-cyan-500 to-sky-500 text-white shadow-3d'
                  : 'border border-white/50 bg-white/60 text-slate-600 shadow-3d-inset hover:text-slate-900'
              }`}
            >
              <span aria-hidden="true">{t.icon}</span>
              {t.label}
            </button>
          )
        })}
      </nav>

      {loading ? (
        <Card3D className="p-6">
          <Spinner full label="Loading MediSmart AI…" />
        </Card3D>
      ) : (
        <div>
          {tab === 'book' && (
            <BookToken doctors={doctors} patients={patients} hospital={hospital} showToast={showToast} />
          )}
          {tab === 'queue' && <MyQueue patients={patients} showToast={showToast} />}
          {tab === 'symptom' && <SymptomChecker showToast={showToast} />}
          {tab === 'report' && <ReportReader patients={patients} showToast={showToast} />}
          {tab === 'billing' && (
            <Billing patients={patients} hospital={hospital} showToast={showToast} />
          )}
        </div>
      )}
    </div>
  )
}
