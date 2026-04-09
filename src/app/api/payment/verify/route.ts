/**
 * API Route: Verify Payment
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory for auth
 * - Service Layer + Observer Pattern: BookingService.confirmBooking()
 *   triggers event → NotificationObserver sends email/SMS
 * - Strategy Pattern: Notifications sent via pluggable strategies
 */

import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function POST(req: Request) {
  try {
    const { supabase } = await SupabaseFactory.createAuthenticatedServerSupabase()
    const container = createServiceContainer(supabase)

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = await req.json()

    // Verify Razorpay signature
    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, train_id, journey_date, seat_number, status, total_fare')
      .eq('id', bookingId)
      .single()
    if (booking.status === 'confirmed') {
      return NextResponse.json({ success: true, paymentId: razorpay_payment_id })
    }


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

    // Service Layer: Confirm booking (triggers Observer events)
    await container.bookingService.confirmBooking(bookingId)

    // Record payment
    if (!bookingId.startsWith('mock-')) {
      const { data: existingPayment } = await supabase
        .from('payments')
        .select('id')
        .eq('transaction_id', razorpay_payment_id)
        .limit(1)

      if (!existingPayment || existingPayment.length === 0) {
        await supabase.from('payments').insert({
          booking_id: bookingId,
          amount: booking.total_fare,
          method: 'razorpay',
          status: 'success',
          transaction_id: razorpay_payment_id,
        })
      }
    }

    // Observer Pattern: The booking:confirmed event was already emitted
    // by confirmBooking(), which triggers NotificationObserver automatically.

    return NextResponse.json({ success: true, paymentId: razorpay_payment_id })

  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
