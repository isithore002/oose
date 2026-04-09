/**
 * API Route: Train Search (with Redis Caching)
 *
 * OOSE Concepts:
 * - Repository Pattern: Uses SupabaseTrainRepository for data access
 * - DTO Pattern: Train domain objects serialized for transport
 * - Factory Pattern: SupabaseFactory for client creation
 * - Strategy Pattern: CacheService with pluggable caching strategies
 *
 * Performance Optimization:
 * - Train searches are cached for 5 minutes (300 seconds)
 * - Reduces database load for frequently searched routes
 * - Falls back to in-memory cache if Redis is unavailable
 */

import { NextResponse } from 'next/server'
import { SupabaseFactory } from '@/lib/supabaseServer'
import { createServiceContainer } from '@/lib/services'
import { getCacheService, CacheService } from '@/lib/cache/CacheService'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const source = searchParams.get('source')?.trim()
  const destination = searchParams.get('destination')?.trim()

  if (!source || !destination) {
    return NextResponse.json({ error: 'source and destination are required' }, { status: 400 })
  }

  try {
    // Get cache service instance
    const cacheService = await getCacheService()

    // Generate cache key for this search
    const cacheKey = CacheService.getTrainSearchKey(source, destination)

    // Try to get from cache first, or fetch from database
    const trains = await cacheService.getOrSet(
      cacheKey,
      async () => {
        // Factory Pattern: Create server client (no auth needed for search)
        const supabase = await SupabaseFactory.createServerSupabase()
        const container = createServiceContainer(supabase)

        // Repository Pattern: Data access abstracted behind interface
        const trains = await container.trainRepository.search(source, destination)

        // Return serialized Train objects
        return trains.map(t => t.toJSON())
      },
      300 // Cache for 5 minutes (300 seconds)
    )

    // Return cached or fresh data
    return NextResponse.json(trains)

  } catch (err: any) {
    console.error('Train search error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
