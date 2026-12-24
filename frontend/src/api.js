// Small fetch wrapper around the MediSmart AI backend.
// All paths are relative to BASE, which defaults to '/api'
// (proxied by Vite in dev, and by nginx in production).

const BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function request(path, { method = 'GET', body, signal } = {}) {
  const url = `${BASE}${path}`
  const options = {
    method,
    headers: { Accept: 'application/json' },
    signal
  }

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(url, options)
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new Error('Network error. Please check your connection.')
  }

  if (res.status === 204) return null

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${res.status}`
    const error = new Error(message)
    error.status = res.status
    error.data = data
    throw error
  }

  return data
}

export const api = {
  // Doctors & patients
  getDoctors: () => request('/doctors'),
  getPatients: () => request('/patients'),

  // Hospital identity (token slip + tax invoice branding)
  getHospital: () => request('/hospital'),

  // Appointments / tokens
  bookAppointment: ({ patientId, doctorId, symptoms }) =>
    request('/appointments/book', {
      method: 'POST',
      body: { patientId, doctorId, symptoms }
    }),
  getTodayQueue: (doctorId) =>
    request(`/appointments/today?doctorId=${encodeURIComponent(doctorId)}`),
  nextPatient: (appointmentId) =>
    request(`/appointments/${encodeURIComponent(appointmentId)}/next`, {
      method: 'POST'
    }),
  getPatientAppointments: (patientId) =>
    request(`/appointments/patient/${encodeURIComponent(patientId)}`),

  // AI
  symptomSummary: (symptoms) =>
    request('/ai/symptom-summary', { method: 'POST', body: { symptoms } }),
  explainReport: (reportText) =>
    request('/ai/report-explain', { method: 'POST', body: { reportText } }),

  // Reports
  saveReport: ({ patientId, reportText }) =>
    request('/reports', { method: 'POST', body: { patientId, reportText } }),
  getPatientReports: (patientId) =>
    request(`/patients/${encodeURIComponent(patientId)}/reports`),

  // Billing
  generateBill: ({ appointmentId, testCharge }) =>
    request('/bills/generate', {
      method: 'POST',
      body: { appointmentId, testCharge }
    }),
  getBillByAppointment: (appointmentId) =>
    request(`/bills/appointment/${encodeURIComponent(appointmentId)}`),

  // Reminders
  getReminders: (appointmentId) =>
    request(`/reminders/appointment/${encodeURIComponent(appointmentId)}`),
  createReminder: ({ appointmentId, medicine, dosage, timeOfDay, instruction }) =>
    request('/reminders', {
      method: 'POST',
      body: { appointmentId, medicine, dosage, timeOfDay, instruction }
    })
}

export default api
