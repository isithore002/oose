/**
 * API Route: Train Search
 * 
 * OOSE Concepts:
 * - Repository Pattern: Uses SupabaseTrainRepository for data access
 * - DTO Pattern: Train domain objects serialized for transport
 * - Factory Pattern: SupabaseFactory for client creation
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const source = searchParams.get('source')?.trim()
  const destination = searchParams.get('destination')?.trim()

  if (!source || !destination) {
    return NextResponse.json({ error: 'source and destination are required' }, { status: 400 })
  }

  try {
    // Factory Pattern: Create server client (no auth needed for search)
    const supabase = await SupabaseFactory.createServerSupabase()
    const container = createServiceContainer(supabase)

    // Repository Pattern: Data access abstracted behind interface
    const trains = await container.trainRepository.search(source, destination)

    // DTO Pattern: Serialize Train domain objects
    return NextResponse.json(trains.map(t => t.toJSON()))

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
