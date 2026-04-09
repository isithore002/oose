/**
 * API Route: Create Razorpay Order
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory for authentication
 * - Thin Controller: Only HTTP concerns handled here
 */

import Razorpay from 'razorpay'
import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json({ error: 'Razorpay keys are not configured' }, { status: 500 })
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })

    // Factory Pattern: Authenticated client creation
    const { session } = await SupabaseFactory.createAuthenticatedServerSupabase()

    const { amount, bookingId } = await req.json()
    if (!bookingId || !amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'Valid bookingId and amount are required' }, { status: 400 })
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `booking_${bookingId}`,
      notes: { bookingId, userId: session.user.id },
    })

    return NextResponse.json({ orderId: order.id, amount: order.amount })

  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
