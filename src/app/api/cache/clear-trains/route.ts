/**
 * API Route: Clear Train Cache
 *
 * Admin-only endpoint to invalidate train search cache.
 * Useful when trains are added, updated, or deleted.
 *
 * OOSE Concepts:
 * - Strategy Pattern: Cache invalidation
 * - Role-based Access Control: Admin only
 */

import { NextResponse } from 'next/server'
import { getCacheService } from '@/lib/cache/CacheService'
import { SupabaseFactory } from '@/lib/supabaseServer'

export async function POST(req: Request) {
  try {
    // Check authentication and authorization
   const supabase = await SupabaseFactory.createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (userData?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Clear all train-related caches
    const cacheService = await getCacheService()
    await cacheService.clearPattern('trains:*')

    return NextResponse.json({
      success: true,
      message: 'Train cache cleared successfully'
    })

  } catch (err: any) {
    console.error('Cache clear error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
