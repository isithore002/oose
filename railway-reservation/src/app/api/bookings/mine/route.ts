/**
 * API Route: My Bookings
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory
 * - Repository Pattern: Data access via BookingRepository
 * - DTO Pattern: Domain objects serialized via toJSON()
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function GET() {
  try {
    const { supabase, session } = await SupabaseFactory.createAuthenticatedServerSupabase()
    const container = createServiceContainer(supabase)

    // Service Layer: Fetch user's bookings
    const bookings = await container.bookingService.getUserBookings(session.user.id)

    // DTO Pattern: Serialize domain objects for transport
    return NextResponse.json(bookings.map(b => b.toJSON()))

  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
