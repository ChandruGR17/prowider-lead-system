'use client'

import { useState, useRef } from 'react'

interface LogEntry {
  time: string
  type: 'ok' | 'err' | 'info'
  msg: string
}

export default function TestToolsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [idempotencyKey, setIdempotencyKey] = useState(`pay_${Date.now()}`)
  const logRef = useRef<HTMLDivElement>(null)

  const addLog = (type: LogEntry['type'], msg: string) => {
    const time = new Date().toLocaleTimeString()
    setLogs((prev) => {
      const next = [...prev, { time, type, msg }]
      setTimeout(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
      }, 50)
      return next
    })
  }

  const setLoaderState = (key: string, val: boolean) =>
    setLoading((prev) => ({ ...prev, [key]: val }))

  // Reset quota via webhook (idempotent)
  const triggerWebhook = async (key?: string) => {
    const usedKey = key ?? idempotencyKey
    addLog('info', `→ POST /api/webhook {type: payment.subscription.renewed, key: ${usedKey}}`)
    try {
      const res = await fetch('/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment.subscription.renewed',
          idempotencyKey: usedKey,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        if (data.alreadyProcessed) {
          addLog('ok', `✓ Already processed (idempotent). No changes made. Key: ${usedKey}`)
        } else {
          addLog('ok', `✓ Webhook processed. All provider quotas reset to 10.`)
        }
      } else {
        addLog('err', `✕ Error: ${data.error}`)
      }
    } catch (err) {
      addLog('err', `✕ Network error: ${(err as Error).message}`)
    }
  }

  const handleResetQuota = async () => {
    setLoaderState('reset', true)
    const key = `pay_${Date.now()}`
    setIdempotencyKey(key)
    addLog('info', `Generating new idempotency key: ${key}`)
    await triggerWebhook(key)
    setLoaderState('reset', false)
  }

  const handleMultipleWebhooks = async () => {
    setLoaderState('multi', true)
    addLog('info', `Calling webhook 3x with SAME key to test idempotency: ${idempotencyKey}`)
    await triggerWebhook(idempotencyKey)
    await triggerWebhook(idempotencyKey)
    await triggerWebhook(idempotencyKey)
    addLog('info', `Done — quota should only reset ONCE regardless of 3 calls.`)
    setLoaderState('multi', false)
  }

  const handleGenerateLeads = async (count: number) => {
    const key = `gen${count}`
    setLoaderState(key, true)
    addLog('info', `Generating ${count} leads concurrently (all at once)…`)

    try {
      const res = await fetch('/api/test-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-leads', count }),
      })
      const data = await res.json()

      if (res.ok) {
        addLog('ok', `✓ ${data.succeeded}/${count} leads created successfully, ${data.failed} failed.`)
        data.results?.forEach((r: { success: boolean; leadId?: number; assignedProviders?: number[]; error?: string }, i: number) => {
          if (r.success) {
            addLog('ok', `  Lead #${r.leadId} → Providers [${r.assignedProviders?.join(', ')}]`)
          } else {
            addLog('err', `  Lead ${i + 1} failed: ${r.error}`)
          }
        })
      } else {
        addLog('err', `✕ Error: ${data.error}`)
      }
    } catch (err) {
      addLog('err', `✕ Network error: ${(err as Error).message}`)
    } finally {
      setLoaderState(key, false)
    }
  }

  const handleClearLogs = () => setLogs([])

  return (
    <div className="page" style={{ maxWidth: 800 }}>
      <div className="page-sub">◈ DEVELOPER TOOLS</div>
      <h1 className="page-title">Test <span className="accent">Panel</span></h1>
      <p className="page-sub" style={{ marginBottom: '2rem' }}>
        Internal tools for testing system reliability. Not accessible from customer UI.
      </p>

      {/* Webhook — Reset Quota */}
      <div className="tool-section">
        <div className="tool-title">🔁 Webhook: Reset Provider Quotas</div>
        <div className="tool-desc">
          Simulates a payment gateway confirming a subscription renewal.<br />
          Quota resets to 10 for all providers. <strong>Only callable via webhook</strong> — not from normal UI.<br /><br />
          Current idempotency key: <code style={{color:'var(--accent)', background:'rgba(232,255,71,0.08)', padding:'0.1rem 0.4rem', borderRadius:3}}>{idempotencyKey}</code>
        </div>
        <div className="tool-actions">
          <button
            className="btn btn-primary"
            disabled={loading['reset']}
            onClick={handleResetQuota}
          >
            {loading['reset'] ? '⏳ Resetting…' : '🔄 Reset Quota (new key)'}
          </button>
        </div>
      </div>

      {/* Idempotency Test */}
      <div className="tool-section">
        <div className="tool-title">🛡️ Idempotency Test</div>
        <div className="tool-desc">
          Calls the webhook 3 times with the <strong>same idempotency key</strong>.<br />
          Expected: quota resets only ONCE. 2nd and 3rd calls return &quot;already processed&quot;.<br />
          This simulates a flaky payment gateway retrying the webhook.
        </div>
        <div className="tool-actions">
          <button
            className="btn btn-blue"
            disabled={loading['multi']}
            onClick={handleMultipleWebhooks}
          >
            {loading['multi'] ? '⏳ Testing…' : '📡 Call Webhook 3× (same key)'}
          </button>
        </div>
      </div>

      {/* Concurrency Test */}
      <div className="tool-section">
        <div className="tool-title">⚡ Concurrency Test: Bulk Lead Generation</div>
        <div className="tool-desc">
          Generates multiple leads <strong>simultaneously</strong> using Promise.all().<br />
          Tests database row-locking, fair allocation consistency, and quota enforcement.<br />
          Check the dashboard to verify correct provider distribution.
        </div>
        <div className="tool-actions">
          <button
            className="btn btn-primary btn-sm"
            disabled={loading['gen5']}
            onClick={() => handleGenerateLeads(5)}
          >
            {loading['gen5'] ? '⏳' : '⚡ 5 Leads'}
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={loading['gen10']}
            onClick={() => handleGenerateLeads(10)}
          >
            {loading['gen10'] ? '⏳' : '⚡ 10 Leads'}
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={loading['gen20']}
            onClick={() => handleGenerateLeads(20)}
          >
            {loading['gen20'] ? '⏳' : '⚡ 20 Leads'}
          </button>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
            (all created concurrently)
          </span>
        </div>
      </div>

      {/* Duplicate Lead Test */}
      <div className="tool-section">
        <div className="tool-title">🚫 Duplicate Lead Test</div>
        <div className="tool-desc">
          The system enforces a DB-level unique constraint: same phone + same service = rejected.<br />
          To test: submit a lead at <code style={{color:'var(--accent2)'}}>{'/request-service'}</code>, then try the same phone + service again.
        </div>
        <div className="tool-actions">
          <a href="/request-service" className="btn btn-ghost btn-sm">
            → Go to Request Form
          </a>
        </div>
      </div>

      {/* Log Output */}
      {logs.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontFamily: 'var(--mono)', color: 'var(--text-dim)' }}>
              ACTIVITY LOG ({logs.length} entries)
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleClearLogs}>Clear</button>
          </div>
          <div className="log-output" ref={logRef}>
            {logs.map((entry, i) => (
              <div key={i} className={`log-entry ${entry.type}`}>
                <span className="log-time">{entry.time}</span>
                <span className="log-msg">{entry.msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
