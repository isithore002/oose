'use client'
import { useEffect, useState } from 'react'

type Status = {
  status:         'on_time' | 'delayed'
  delayMinutes:   number
  currentStation: string
  nextStation:    string
  lastUpdated:    string
}

export default function TrainStatusBadge({ trainId }: { trainId: string }) {
  const [status, setStatus] = useState<Status | null>(null)

  useEffect(() => {
    function fetchStatus() {
      fetch(`/api/trains/status?trainId=${trainId}`)
        .then(r => r.json())
        .then((data) => {
          if (!data.error) setStatus(data)
        })
    }
    fetchStatus()
    const interval = setInterval(fetchStatus, 60000) // refresh every minute
    return () => clearInterval(interval)
  }, [trainId])

  if (!status) return null

  const isOnTime = status.status === 'on_time'

  return (
    <div style={{
      background: isOnTime ? '#0d2e1a' : '#2e1a0d',
      border:     `1px solid ${isOnTime ? '#1a4a2a' : '#4a2a0d'}`,
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 13,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ color: isOnTime ? '#4ade80' : '#fb923c', fontWeight: 500 }}>
          {isOnTime ? 'On time' : `Delayed ${status.delayMinutes} min`}
        </span>
        <span style={{ color: '#444', fontSize: 11 }}>
          Updated {new Date(status.lastUpdated).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <p style={{ color: '#666', fontSize: 12, margin: 0 }}>
        Currently at <span style={{ color: '#aaa' }}>{status.currentStation}</span>
        {' · '}Next: <span style={{ color: '#aaa' }}>{status.nextStation}</span>
      </p>
    </div>
  )
}
