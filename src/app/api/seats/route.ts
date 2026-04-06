import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const trainId = searchParams.get('trainId')
  const date    = searchParams.get('date')

  if (!trainId || !date)
    return NextResponse.json({ error: 'trainId and date required' }, { status: 400 })

  try {
    const supabase = await SupabaseFactory.createServerSupabase()

    const { data, error } = await supabase
      .from('bookings')
      .select('seat_number')
      .eq('train_id', trainId)
      .eq('journey_date', date)
      .neq('status', 'cancelled')

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const takenSeats = data.map(b => b.seat_number).filter(Boolean)
    return NextResponse.json({ takenSeats })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
