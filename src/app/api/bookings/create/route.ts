/**
 * API Route: Create Booking
 * 
 * OOSE Concepts demonstrated:
 * - Uses Factory Pattern (SupabaseFactory) to create authenticated client
 * - Uses Service Layer (BookingService) for business logic
 * - Uses Dependency Injection Container (ServiceContainer) for wiring
 * - The API route is now a thin controller — it only handles HTTP concerns
 *   (request parsing, response formatting, error handling)
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function POST(req: Request) {
  try {
    // Factory Pattern: Create authenticated Supabase client
    const { supabase, session } = await SupabaseFactory.createAuthenticatedServerSupabase()

    // Dependency Injection: Create service container with all dependencies wired
    const container = createServiceContainer(supabase)

    // Parse request body
    const body = await req.json()
    const {
      train_id,
      journey_date,
      passenger_name,
      passenger_age,
      passenger_gender,
      total_fare,
      seat_number,
      status,
    } = body

    // Fallback logic: Ensure user exists in public.users before booking
    // This resolves missing auth triggers on Supabase side inserting into public users
    const adminSupabase = SupabaseFactory.getServiceSupabase()
    await adminSupabase.from('users').upsert({
      id: session.user.id,
      email: session.user.email,
      full_name: session.user.user_metadata?.name || 'Passenger',
      role: 'passenger'
    }, { onConflict: 'id' }).select()

    // Service Layer: Delegate business logic to BookingService
    const booking = await container.bookingService.createBooking({
      userId: session.user.id,
      trainId: train_id,
      journeyDate: journey_date,
      passengerName: passenger_name,
      passengerAge: passenger_age ?? 25,
      passengerGender: passenger_gender ?? 'Other',
      totalFare: total_fare,
      seatNumber: seat_number,
      status: status ?? 'waiting',
    })

    // Return serialized domain object (DTO pattern)
    return NextResponse.json({ booking: booking.toJSON(), pnr: booking.pnr })

  } catch (err: any) {
    // Error handling using polymorphism — different error types get different responses
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
