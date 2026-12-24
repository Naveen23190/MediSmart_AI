import React from 'react'
import { inr, fmtDate, fmtDateTime } from '../utils.js'

const money = (v) => inr(v, { decimals: 2 })

function Meta({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-slate-800">{value ?? '—'}</p>
    </div>
  )
}

/**
 * A real-world GST tax invoice: hospital GSTIN header, invoice number and date,
 * billed-to / consultation blocks, an itemised table, GST split and amount in words.
 */
export default function TaxInvoice({ bill, hospital }) {
  if (!bill) return null

  const gstRate = Number(bill.gstRate || 0)
  const halfRate = gstRate / 2
  const gstAmount = Number(bill.gstAmount || 0)
  const cgst = gstAmount / 2
  const sgst = gstAmount - cgst
  const taxable = Number(bill.consultationFee || 0) + Number(bill.testCharge || 0)

  const items = [
    { desc: `Consultation Fee — ${bill.doctorName || 'Doctor'}`, amount: Number(bill.consultationFee || 0) }
  ]
  if (Number(bill.testCharge || 0) > 0) {
    items.push({ desc: 'Diagnostic Test Charges', amount: Number(bill.testCharge || 0) })
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-3d-lg">
      <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Tax Invoice
        </span>
        <button
          type="button"
          onClick={() => window.print()}
          className="press-3d rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 shadow-3d transition hover:bg-teal-50"
        >
          🖨️ Print invoice
        </button>
      </div>

      <div className="printable bg-white p-5 text-slate-700">
        {/* Hospital header + title */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-800 pb-3">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-teal-500 to-cyan-500 text-xl font-black text-white shadow-3d">
              M
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-extrabold text-slate-900">
                {hospital?.name || 'MediSmart Hospital'}
              </p>
              {hospital?.tagline ? (
                <p className="text-[11px] italic text-teal-700">{hospital.tagline}</p>
              ) : null}
              <p className="mt-1 max-w-[280px] text-[11px] leading-snug text-slate-500">
                {hospital?.address}
                <br />
                Phone: {hospital?.phone} · {hospital?.email}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-slate-600">
                GSTIN: {hospital?.gstin || '—'} · Reg. No: {hospital?.registrationNo || '—'}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-xl font-black uppercase tracking-wider text-slate-900">
              Tax Invoice
            </p>
            <p className="text-[11px] text-slate-500">Original for Recipient</p>
          </div>
        </div>

        {/* Invoice meta */}
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:grid-cols-4">
          <Meta label="Invoice No." value={bill.invoiceNo} />
          <Meta label="Invoice Date" value={fmtDate(bill.invoiceDate)} />
          <Meta label="Payment Mode" value="Cash" />
          <Meta label="Token No." value={bill.tokenNo} />
        </div>

        {/* Billed to + consultation */}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Billed To
            </p>
            <p className="font-display text-sm font-bold text-slate-900">{bill.patientName || '—'}</p>
            <p className="text-[12px] text-slate-600">
              {bill.patientAge ?? '—'} yrs · {bill.patientGender || '—'}
            </p>
            <p className="text-[12px] text-slate-600">Mobile: {bill.patientPhone || '—'}</p>
            <p className="text-[12px] text-slate-600">
              Patient ID: P-{String(bill.appointmentId ?? 0).padStart(4, '0')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Consultation
            </p>
            <p className="font-display text-sm font-bold text-slate-900">{bill.doctorName || '—'}</p>
            <p className="text-[12px] text-slate-600">{bill.doctorSpecialization || '—'}</p>
            <p className="text-[12px] text-slate-600">Room / OPD: {bill.doctorRoom || '—'}</p>
            <p className="text-[12px] text-slate-600">Bill Date: {fmtDateTime(bill.createdAt)}</p>
          </div>
        </div>

        {/* Items table */}
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
                <th className="w-10 px-3 py-2 font-bold">#</th>
                <th className="px-3 py-2 font-bold">Description</th>
                <th className="w-14 px-3 py-2 text-center font-bold">Qty</th>
                <th className="w-24 px-3 py-2 text-right font-bold">Rate</th>
                <th className="w-28 px-3 py-2 text-right font-bold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.desc} className="border-t border-slate-100">
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2 text-slate-700">{it.desc}</td>
                  <td className="px-3 py-2 text-center text-slate-600">1</td>
                  <td className="px-3 py-2 text-right text-slate-700 tabular-nums">{money(it.amount)}</td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-800 tabular-nums">
                    {money(it.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-3 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value</span>
              <span className="tabular-nums">{money(taxable)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>CGST @ {halfRate}%</span>
              <span className="tabular-nums">{money(cgst)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST @ {halfRate}%</span>
              <span className="tabular-nums">{money(sgst)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t-2 border-slate-800 pt-2">
              <span className="font-display text-base font-bold text-slate-900">Grand Total</span>
              <span className="font-display text-lg font-black text-teal-700 tabular-nums">
                {money(bill.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Amount in words */}
        <div className="mt-3 rounded-xl bg-teal-50 px-3 py-2 ring-1 ring-teal-100">
          <span className="text-[11px] font-bold uppercase tracking-wide text-teal-700">
            Amount in words:{' '}
          </span>
          <span className="text-sm font-semibold text-slate-800">{bill.amountInWords || '—'}</span>
        </div>

        {/* Signature + footer */}
        <div className="mt-6 flex items-end justify-between gap-4">
          <p className="max-w-[320px] text-[10px] leading-snug text-slate-400">
            This is a computer-generated invoice and does not require a physical signature. Fees once
            paid are non-refundable. For queries call {hospital?.phone || 'the hospital'}.
          </p>
          <div className="text-center">
            <div className="h-8" />
            <p className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-600">
              For {hospital?.name || 'MediSmart Hospital'}
            </p>
            <p className="text-[10px] text-slate-400">Authorised Signatory</p>
          </div>
        </div>
      </div>
    </div>
  )
}
