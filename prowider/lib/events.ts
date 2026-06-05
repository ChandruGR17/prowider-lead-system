// Simple server-side event bus for SSE connections
// In production, use Redis pub/sub or similar for multi-instance deployments

type Listener = () => void

const listeners = new Set<Listener>()

export function subscribe(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function broadcast(): void {
  for (const fn of listeners) {
    try {
      fn()
    } catch {
      listeners.delete(fn)
    }
  }
}
