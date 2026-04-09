import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!webhookSecret) {
      // Webhook is optional in local/test callback-only setups.
      return NextResponse.json({ received: true, skipped: 'Webhook secret not configured' })
    }

    const signature = req.headers.get('x-razorpay-signature')
    if (!signature) {
      return NextResponse.json({ error: 'Missing webhook signature' }, { status: 400 })
    }

    const rawBody = await req.text()
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex')

    if (expectedSignature !== signature) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
    }

    const payload = JSON.parse(rawBody)
    const event = payload?.event
    if (event !== 'payment.captured') {
      return NextResponse.json({ received: true })
    }

    const paymentEntity = payload?.payload?.payment?.entity
    const bookingId = paymentEntity?.notes?.bookingId
    const paymentId = paymentEntity?.id
    const amountInPaise = paymentEntity?.amount

    if (!bookingId || !paymentId) {
      return NextResponse.json({ error: 'Missing booking reference in webhook payload' }, { status: 400 })
    }

    const supabase = SupabaseFactory.getServiceSupabase()
    const container = createServiceContainer(supabase)

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, status, total_fare')
      .eq('id', bookingId)
      .single()

    if (bookingError || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    if (booking.status !== 'confirmed') {
      await container.bookingService.confirmBooking(bookingId)
    }

    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id')
      .eq('transaction_id', paymentId)
      .limit(1)

    if (!existingPayment || existingPayment.length === 0) {
      await supabase.from('payments').insert({
        booking_id: bookingId,
        amount: amountInPaise ? amountInPaise / 100 : booking.total_fare,
        method: 'razorpay',
        status: 'success',
        transaction_id: paymentId,
      })
    }

    return NextResponse.json({ received: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
