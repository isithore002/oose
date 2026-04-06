'use client'
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

type Analytics = {
  revenueChart:     { date: string; revenue: number }[]
  topRoutes:        { route: string; bookings: number; revenue: number }[]
  totalRevenue:     number
  totalBookings:    number
  cancellationRate: number
}

const GOLD = '#ccaa66'
const DARK = '#1a1a1a'

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: DARK, border: '1px solid #2a2a2a', borderRadius: 12, padding: '1.25rem' }}>
      <p style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>{label}</p>
      <p style={{ color: GOLD, fontSize: 26, fontWeight: 500 }}>{value}</p>
      {sub && <p style={{ color: '#444', fontSize: 11, marginTop: 4 }}>{sub}</p>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#222', border: '1px solid #333', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: '#888', fontSize: 12, margin: '0 0 4px' }}>{label}</p>
      <p style={{ color: GOLD, fontSize: 14, fontWeight: 500, margin: 0 }}>
        ₹{Number(payload[0].value).toLocaleString('en-IN')}
      </p>
    </div>
  )
}

export default function ManagerDashboard() {
  const [data, setData]       = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/manager/analytics')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
  }, [])

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#555', fontSize: 14 }}>Loading analytics…</p>
      </div>
    )
  }

  if (!data) return null

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '2rem 1rem', paddingTop: '80px', minHeight: '100vh', background: '#111' }}>
      <h1 style={{ color: GOLD, fontSize: 22, fontWeight: 500, marginBottom: '1.5rem' }}>
        Manager analytics
      </h1>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: '2rem' }}>
        <StatCard label="Total revenue" value={`₹${data.totalRevenue.toLocaleString('en-IN')}`} sub="All time" />
        <StatCard label="Total bookings" value={data.totalBookings.toString()} sub="Confirmed" />
        <StatCard label="Cancellation rate" value={`${data.cancellationRate}%`} sub="Of all bookings" />
        <StatCard label="Active routes" value={data.topRoutes.length.toString()} sub="With bookings" />
      </div>

      {/* 7-day revenue chart */}
      <div style={{ background: DARK, border: '1px solid #2a2a2a', borderRadius: 12, padding: '1.5rem', marginBottom: '1.5rem' }}>
        <p style={{ color: '#aaa', fontSize: 14, fontWeight: 500, marginBottom: '1.25rem' }}>
          7-day revenue trend
        </p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.revenueChart} barSize={28}>
            <XAxis dataKey="date" tick={{ fill: '#555', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#555', fontSize: 11 }} axisLine={false} tickLine={false}
              tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff08' }} />
            <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
              {data.revenueChart.map((_, i) => (
                <Cell key={i} fill={i === data.revenueChart.length - 1 ? GOLD : '#2a2a2a'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top routes table */}
      <div style={{ background: DARK, border: '1px solid #2a2a2a', borderRadius: 12, padding: '1.5rem' }}>
        <p style={{ color: '#aaa', fontSize: 14, fontWeight: 500, marginBottom: '1.25rem' }}>
          Top performing routes
        </p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #2a2a2a' }}>
              {['Route', 'Bookings', 'Revenue'].map(h => (
                <th key={h} style={{ color: '#555', fontWeight: 400, padding: '0 0 10px', textAlign: h === 'Route' ? 'left' : 'right' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.topRoutes.map((r, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ color: '#ddd', padding: '10px 0' }}>{r.route}</td>
                <td style={{ color: '#888', textAlign: 'right' }}>{r.bookings}</td>
                <td style={{ color: GOLD, fontWeight: 500, textAlign: 'right' }}>
                  ₹{r.revenue.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
