import Link from 'next/link'

export default function HomePage() {
  return (
    <>
      <div className="hero">
        <div className="page-sub">◈ PROWIDER LEAD SYSTEM v1.0</div>
        <h1 className="hero-title">
          Smart Lead <span className="accent">Distribution</span> for Service Providers
        </h1>
        <p className="hero-desc">
          Customers submit service enquiries. The system automatically assigns leads 
          to the right providers using fair, deterministic round-robin allocation 
          with mandatory assignment rules.
        </p>
        <div className="hero-actions">
          <Link href="/request-service" className="btn btn-primary">
            ➕ Submit Service Request
          </Link>
          <Link href="/dashboard" className="btn btn-ghost">
            📊 View Dashboard
          </Link>
        </div>
      </div>

      <div className="page">
        <hr className="divider" />
        <div className="page-sub">ASSIGNMENT RULES</div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '1rem' }}>
          Mandatory Provider Assignments
        </h2>
        <div className="rule-grid">
          <div className="rule-card">
            <div className="rule-service">Service 1</div>
            <div className="rule-providers">
              <span className="badge badge-yellow" style={{marginRight:'0.3rem'}}>Provider 1</span> always assigned
              <br /><br />
              <span className="accent2" style={{fontSize:'0.78rem',fontFamily:'var(--mono)'}}>
                Fair pool: Providers 2, 3, 4
              </span>
            </div>
          </div>
          <div className="rule-card">
            <div className="rule-service">Service 2</div>
            <div className="rule-providers">
              <span className="badge badge-yellow" style={{marginRight:'0.3rem'}}>Provider 5</span> always assigned
              <br /><br />
              <span className="accent2" style={{fontSize:'0.78rem',fontFamily:'var(--mono)'}}>
                Fair pool: Providers 6, 7, 8
              </span>
            </div>
          </div>
          <div className="rule-card">
            <div className="rule-service">Service 3</div>
            <div className="rule-providers">
              <span className="badge badge-yellow" style={{marginRight:'0.3rem'}}>Provider 1</span>
              <span className="badge badge-yellow" style={{marginRight:'0.3rem'}}>Provider 4</span> always assigned
              <br /><br />
              <span className="accent2" style={{fontSize:'0.78rem',fontFamily:'var(--mono)'}}>
                Fair pool: Providers 2, 3, 5, 6, 7, 8
              </span>
            </div>
          </div>
        </div>

        <hr className="divider" />
        <div className="page-sub">HOW IT WORKS</div>
        <div className="rule-grid">
          {[
            { icon: '🎯', title: 'Exactly 3 Providers', desc: 'Every lead is assigned to exactly 3 providers — mandatory first, then fair pool fills remaining slots.' },
            { icon: '🔄', title: 'Round-Robin Fairness', desc: 'Persistent allocation state ensures equal distribution over time. No random selection — fully deterministic.' },
            { icon: '📊', title: 'Monthly Quota', desc: 'Each provider has a quota of 10 leads/month. Full providers are skipped automatically.' },
            { icon: '⚡', title: 'Real-Time Updates', desc: 'Dashboard updates instantly via Server-Sent Events. No refresh needed.' },
            { icon: '🔒', title: 'Concurrency Safe', desc: 'Database row-level locking prevents duplicate assignments even under simultaneous requests.' },
            { icon: '🔁', title: 'Idempotent Webhooks', desc: 'Webhook quota resets are idempotent. Calling twice produces the same result as calling once.' },
          ].map((item) => (
            <div key={item.title} className="rule-card">
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{item.icon}</div>
              <div style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.9rem' }}>{item.title}</div>
              <div style={{ color: 'var(--text-dim)', fontSize: '0.8rem', lineHeight: 1.6, fontFamily: 'var(--mono)' }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
