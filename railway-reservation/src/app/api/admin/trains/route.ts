/**
 * API Route: Admin Train Management
 * 
 * OOSE Concepts:
 * - Factory Pattern: SupabaseFactory for client creation
 * - Repository Pattern: TrainRepository for data access
 * - DTO Pattern: Train domain objects with toJSON()
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory, AuthenticationError } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'

// GET all trains
export async function GET() {
  try {
    const supabase = await SupabaseFactory.createServerSupabase()
    const container = createServiceContainer(supabase)

    // Repository Pattern: Abstracted data access
    const trains = await container.trainRepository.findAll()

    return NextResponse.json({ trains: trains.map(t => t.toJSON()) })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// POST: Add a new train (admin only)
export async function POST(req: Request) {
  try {
    const { supabase } = await SupabaseFactory.createAuthenticatedServerSupabase()
    const container = createServiceContainer(supabase)

    const body = await req.json()

    // Repository Pattern: Create via repository (not raw SQL)
    const train = await container.trainRepository.create(body)

    return NextResponse.json(train.toJSON())
  } catch (err: any) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// PATCH: Update train details
export async function PATCH(req: Request) {
  try {
    const supabase = await SupabaseFactory.createServerSupabase()
    const body = await req.json()
    const { id, ...updates } = body

    const { data, error } = await supabase
      .from('trains').update(updates).eq('id', id).select()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
