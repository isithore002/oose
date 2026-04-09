import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function POST(req: Request) {
  try {
    const { supabase } = await SupabaseFactory.createAuthenticatedServerSupabase()
    const container = createServiceContainer(supabase)
    const { bookingId } = await req.json()

    if (!bookingId) {
      return NextResponse.json({ error: 'bookingId is required' }, { status: 400 })
    }

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, train_id, journey_date, seat_number')
      .eq('id', bookingId)
      .single()

    if (bookingError || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    if (booking.seat_number) {
      const { data: seatConflict, error: conflictError } = await supabase
        .from('bookings')
        .select('id')
        .eq('train_id', booking.train_id)
        .eq('journey_date', booking.journey_date)
        .eq('seat_number', booking.seat_number)
        .eq('status', 'confirmed')
        .neq('id', bookingId)
        .limit(1)

      if (conflictError) {
        return NextResponse.json({ error: conflictError.message }, { status: 500 })
      }

      if (seatConflict && seatConflict.length > 0) {
        return NextResponse.json({ error: 'Seat already booked by another passenger' }, { status: 409 })
      }
    }

    await container.bookingService.confirmBooking(bookingId)

    await supabase.from('payments').insert({
      booking_id: bookingId,
      amount: 0,
      method: 'mock-upi',
      status: 'success',
      transaction_id: `mock_${Date.now()}`,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
