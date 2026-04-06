/**
 * API Route: Manager Analytics
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory for server client
 * - This route still uses direct Supabase queries for complex
 *   aggregation queries that don't map cleanly to the Repository pattern.
 *   This is a pragmatic choice — not every query needs to go through
 *   a repository (YAGNI principle).
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'

export async function GET() {
  try {
    // Factory Pattern: Server client creation
    const supabase = await SupabaseFactory.createServerSupabase()

    // Last 7 days revenue
    const { data: payments } = await supabase
      .from('payments')
      .select('amount, created_at')
      .eq('status', 'success')
      .gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString())

    // All bookings for analysis
    const { data: bookings } = await supabase
      .from('bookings')
      .select('status, total_fare, created_at, trains(source, destination)')

    // Build 7-day revenue array
    const revenueByDay: Record<string, number> = {}
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000)
      revenueByDay[d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })] = 0
    }
    payments?.forEach(p => {
      const key = new Date(p.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
      if (key in revenueByDay) revenueByDay[key] += p.amount
    })

    const revenueChart = Object.entries(revenueByDay).map(([date, revenue]) => ({ date, revenue }))

    // Top routes (aggregation doesn't fit Repository pattern well)
    const routeMap: Record<string, { route: string; bookings: number; revenue: number }> = {}
    bookings?.filter(b => b.status === 'confirmed').forEach((b: any) => {
      if (!b.trains) return
      const key = `${b.trains.source} → ${b.trains.destination}`
      if (!routeMap[key]) routeMap[key] = { route: key, bookings: 0, revenue: 0 }
      routeMap[key].bookings++
      routeMap[key].revenue += b.total_fare
    })
    const topRoutes = Object.values(routeMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    // Summary stats
    const totalRevenue  = bookings?.filter(b => b.status === 'confirmed').reduce((s, b) => s + b.total_fare, 0) ?? 0
    const totalBookings = bookings?.filter(b => b.status === 'confirmed').length ?? 0
    const cancelled     = bookings?.filter(b => b.status === 'cancelled').length ?? 0
    const cancellationRate = totalBookings > 0 ? Math.round((cancelled / (totalBookings + cancelled)) * 100) : 0

    return NextResponse.json({ revenueChart, topRoutes, totalRevenue, totalBookings, cancellationRate })

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
