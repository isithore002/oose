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
    const { supabase, session } = await SupabaseFactory.createAuthenticatedServerSupabase()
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

    // Service Layer: Confirm booking (triggers Observer events)
    await container.bookingService.confirmBooking(bookingId)

    // Record payment
    await supabase.from('payments').insert({
      booking_id:     bookingId,
      amount:         0,
      method:         'razorpay',
      status:         'success',
      transaction_id: razorpay_payment_id,
    })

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
