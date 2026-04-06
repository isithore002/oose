/**
 * API Route: Cancel Booking
 * 
 * OOSE Concepts demonstrated:
 * - Thin Controller: Only handles HTTP, delegates to service
 * - Domain Logic: Cancellation rules validated by Booking model
 * - Service Layer: BookingService orchestrates the workflow
 * - Observer Pattern: Cancellation event triggers notifications
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function POST(req: Request) {
  try {
    // Factory Pattern: Create authenticated client
    const { supabase, session } = await SupabaseFactory.createAuthenticatedServerSupabase()

    // Dependency Injection Container
    const container = createServiceContainer(supabase)

    const { bookingId } = await req.json()

    // Service Layer: All business logic (validation, state transition,
    // seat restoration, refund calculation) is in BookingService
    const result = await container.bookingService.cancelBooking(bookingId, session.user.id)

    return NextResponse.json(result)

  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (err.message === 'Booking not found') {
      return NextResponse.json({ error: err.message }, { status: 404 })
    }
    if (err.message.includes('already cancelled') || err.message.includes('Cannot cancel')) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
