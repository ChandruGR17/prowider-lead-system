'use client'

import { useState, useEffect } from 'react'

interface Service {
  id: number
  name: string
  description: string | null
}

interface SubmitResult {
  success: boolean
  lead?: {
    id: number
    name: string
    service: { name: string }
    assignments: Array<{ provider: { id: number; name: string } }>
  }
  assignedProviderIds?: number[]
  error?: string
}

export default function RequestServicePage() {
  const [services, setServices] = useState<Service[]>([])
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    serviceId: '',
    description: '',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)

  useEffect(() => {
    fetch('/api/services')
      .then((r) => r.json())
      .then(setServices)
      .catch(() => {})
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setResult(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          serviceId: parseInt(form.serviceId, 10),
        }),
      })
      const data = await res.json()

      if (res.ok) {
        setResult({ success: true, ...data })
        setForm({ name: '', phone: '', city: '', serviceId: '', description: '' })
      } else {
        setResult({ success: false, error: data.error || 'Submission failed' })
      }
    } catch {
      setResult({ success: false, error: 'Network error. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-sub">◈ CUSTOMER PORTAL</div>
      <h1 className="page-title">Request a <span className="accent">Service</span></h1>
      <p className="page-sub" style={{ marginBottom: '2rem' }}>
        Submit your service enquiry and we will connect you with the right providers.
      </p>

      {result && (
        <div className={`alert ${result.success ? 'alert-success' : 'alert-error'}`}>
          <div>
            {result.success ? (
              <>
                <strong>✓ Request submitted successfully!</strong>
                <br />
                Lead #{result.lead?.id} created for {result.lead?.service?.name}.
                <br />
                Assigned to: {result.lead?.assignments?.map((a) => a.provider.name).join(', ')}
              </>
            ) : (
              <>
                <strong>✕ Submission failed</strong>
                <br />
                {result.error}
              </>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              required
              placeholder="e.g. Rahul Sharma"
              value={form.name}
              onChange={handleChange}
            />
          </div>

          <div className="field">
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              placeholder="e.g. 9999999999"
              value={form.phone}
              onChange={handleChange}
            />
          </div>

          <div className="field">
            <label htmlFor="city">City</label>
            <input
              id="city"
              name="city"
              type="text"
              required
              placeholder="e.g. Mumbai"
              value={form.city}
              onChange={handleChange}
            />
          </div>

          <div className="field">
            <label htmlFor="serviceId">Service Type</label>
            <select
              id="serviceId"
              name="serviceId"
              required
              value={form.serviceId}
              onChange={handleChange}
            >
              <option value="">Select a service…</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}{s.description ? ` — ${s.description}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field form-full">
            <label htmlFor="description">Description (optional)</label>
            <textarea
              id="description"
              name="description"
              placeholder="Describe what you need help with…"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-full">
            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading}
            >
              {loading ? '⏳ Submitting…' : '➕ Submit Request'}
            </button>
          </div>
        </div>
      </form>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontFamily: 'var(--mono)', lineHeight: 1.7 }}>
          <strong style={{ color: 'var(--text)' }}>ℹ Note:</strong> The same phone number cannot submit 
          multiple requests for the same service. You may request different services with the same number.
        </div>
      </div>
    </div>
  )
}
