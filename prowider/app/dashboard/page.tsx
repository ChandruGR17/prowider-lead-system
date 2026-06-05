'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface Lead {
  id: number
  name: string
  phone: string
  city: string
  service: string
  description: string | null
  assignedAt: string
  createdAt: string
}

interface Provider {
  id: number
  name: string
  email: string | null
  monthlyQuota: number
  leadsReceived: number
  remainingQuota: number
  leads: Lead[]
}

export default function DashboardPage() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [newLeadIds, setNewLeadIds] = useState<Set<number>>(new Set())
  const prevLeadIdsRef = useRef<Set<number>>(new Set())
  const [selectedProvider, setSelectedProvider] = useState<number | null>(null)

  const fetchProviders = useCallback(async () => {
    try {
      const res = await fetch('/api/providers')
      const data: Provider[] = await res.json()

      // Find new leads to highlight
      const allCurrentIds = new Set<number>()
      data.forEach((p) => p.leads.forEach((l) => allCurrentIds.add(l.id)))

      const newIds = new Set<number>()
      allCurrentIds.forEach((id) => {
        if (!prevLeadIdsRef.current.has(id)) newIds.add(id)
      })

      if (newIds.size > 0) {
        setNewLeadIds(newIds)
        setTimeout(() => setNewLeadIds(new Set()), 3000)
      }

      prevLeadIdsRef.current = allCurrentIds
      setProviders(data)
      setLastUpdate(new Date())
    } catch (err) {
      console.error('Failed to fetch providers:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  // SSE connection for real-time updates
  useEffect(() => {
    let es: EventSource
    let retryTimeout: ReturnType<typeof setTimeout>

    const connect = () => {
      es = new EventSource('/api/events')

      es.onopen = () => setConnected(true)

      es.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.type === 'update') {
          fetchProviders()
        }
      }

      es.onerror = () => {
        setConnected(false)
        es.close()
        // Reconnect after 3s
        retryTimeout = setTimeout(connect, 3000)
      }
    }

    connect()

    return () => {
      es?.close()
      clearTimeout(retryTimeout)
    }
  }, [fetchProviders])

  const getQuotaPercent = (p: Provider) => (p.leadsReceived / p.monthlyQuota) * 100
  const getQuotaClass = (p: Provider) => {
    const pct = getQuotaPercent(p)
    if (pct >= 100) return 'full'
    if (pct >= 70) return 'warn'
    return ''
  }

  const displayed = selectedProvider
    ? providers.filter((p) => p.id === selectedProvider)
    : providers

  return (
    <div className="page-wide">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.5rem' }}>
        <div>
          <div className="page-sub">◈ PROVIDER DASHBOARD</div>
          <h1 className="page-title">Lead <span className="accent">Overview</span></h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingTop: '1rem' }}>
          {lastUpdate && (
            <span style={{ fontSize: '0.72rem', fontFamily: 'var(--mono)', color: 'var(--text-dim)' }}>
              Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
          <span className={`live-dot ${connected ? '' : 'disconnected-dot'}`}>
            {connected ? 'LIVE' : 'RECONNECTING'}
          </span>
        </div>
      </div>

      {/* Summary stats */}
      {providers.length > 0 && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <div className="badge badge-blue">
            {providers.reduce((s, p) => s + p.leadsReceived, 0)} total leads assigned
          </div>
          <div className="badge badge-yellow">
            {providers.filter((p) => p.remainingQuota === 0).length} providers at quota
          </div>
          <div className="badge badge-green">
            {providers.filter((p) => p.remainingQuota > 0).length} providers available
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <button
          className={`btn btn-sm ${selectedProvider === null ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setSelectedProvider(null)}
        >
          All Providers
        </button>
        {providers.map((p) => (
          <button
            key={p.id}
            className={`btn btn-sm ${selectedProvider === p.id ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setSelectedProvider(selectedProvider === p.id ? null : p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
          Loading providers…
        </div>
      ) : (
        <div className="provider-grid">
          {displayed.map((provider) => (
            <div
              key={provider.id}
              className={`provider-card ${newLeadIds.size > 0 && provider.leads.some((l) => newLeadIds.has(l.id)) ? 'highlight' : ''}`}
            >
              <div className="provider-header">
                <div>
                  <div className="provider-name">{provider.name}</div>
                  <div className="provider-id">ID: {provider.id}</div>
                </div>
                <span className={`badge ${provider.remainingQuota === 0 ? 'badge-red' : provider.remainingQuota <= 3 ? 'badge-yellow' : 'badge-green'}`}>
                  {provider.remainingQuota === 0 ? 'FULL' : `${provider.remainingQuota} left`}
                </span>
              </div>

              <div className="provider-stats">
                <div className="stat-item">
                  <span className="stat-label">Leads Received</span>
                  <span className="stat-value accent">{provider.leadsReceived}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Monthly Quota</span>
                  <span className="stat-value">{provider.monthlyQuota}</span>
                </div>
              </div>

              <div className="quota-bar">
                <div
                  className={`quota-fill ${getQuotaClass(provider)}`}
                  style={{ width: `${Math.min(100, getQuotaPercent(provider))}%` }}
                />
              </div>

              {provider.leads.length === 0 ? (
                <div className="lead-empty">No leads yet</div>
              ) : (
                <div className="lead-list">
                  {provider.leads.slice(0, 5).map((lead) => (
                    <div
                      key={lead.id}
                      className={`lead-item ${newLeadIds.has(lead.id) ? 'lead-item-new' : ''}`}
                    >
                      <div className="lead-name">{lead.name}</div>
                      <div className="lead-meta">
                        {lead.service} · {lead.city} · #{lead.id}
                      </div>
                    </div>
                  ))}
                  {provider.leads.length > 5 && (
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontFamily: 'var(--mono)', paddingLeft: '0.25rem' }}>
                      +{provider.leads.length - 5} more leads
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
