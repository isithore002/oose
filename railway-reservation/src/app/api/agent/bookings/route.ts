/**
 * API Route: Agent Bookings
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory eliminates boilerplate
 * - Service Layer: BookingService.getAllBookings() handles the logic
 * - Thin Controller: Route only handles HTTP concerns
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const pnr = searchParams.get('pnr')

  try {
    const { supabase } = await SupabaseFactory.createAuthenticatedServerSupabase()
    const container = createServiceContainer(supabase)

    // Service Layer: Delegate to BookingService
    const bookings = await container.bookingService.getAllBookings(pnr || undefined)

    // DTO Pattern: Serialize domain objects
    return NextResponse.json(bookings.map(b => b.toJSON()))

  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
