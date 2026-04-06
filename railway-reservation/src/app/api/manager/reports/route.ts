import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'

export async function GET() {
  try {
    const supabase = await SupabaseFactory.createServerSupabase()

    const { data: revenue, error: revErr } = await supabase
      .from('payments')
      .select('amount, created_at, status')
      .eq('status', 'success')

    const { data: bookings, error: bookErr } = await supabase
      .from('bookings')
      .select('status, train_id, created_at')

    const { data: topRoutes, error: routeErr } = await supabase
      .from('bookings')
      .select('train_id, trains(source, destination)')
      .eq('status', 'confirmed')

    return NextResponse.json({ 
      revenue: revenue || [], 
      bookings: bookings || [], 
      topRoutes: topRoutes || [] 
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
