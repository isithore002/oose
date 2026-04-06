import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const trainId = searchParams.get('trainId')
    const date = searchParams.get('date')

    if (!trainId) return NextResponse.json({ taken: [] })

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } catch {}
          }
        }
      }
    )

    // Select seat_number from active bookings for this train & date
    let query = supabase
      .from('bookings')
      .select('seat_number')
      .eq('train_id', trainId)
      .eq('status', 'confirmed')
      
    if (date) {
      query = query.eq('journey_date', date)
    }

    const { data, error } = await query

    if (error) {
      console.error("No seat_number column yet or error:", error)
      return NextResponse.json({ taken: [] })
    }

    const taken = data
      .map(b => b.seat_number)
      .filter(s => !!s)

    return NextResponse.json({ taken })
  } catch (err: any) {
    return NextResponse.json({ taken: [] })
  }
}
