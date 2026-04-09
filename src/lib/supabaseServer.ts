/**
 * OOSE Concept: Factory Pattern (Server-Side)
 * 
 * This file contains the server-only Supabase factory methods.
 * Separated from supabase.ts to avoid importing 'next/headers'
 * in client component bundles.
 * 
 * Factory Pattern: Encapsulates the repetitive cookie handling
 * boilerplate that was previously duplicated in every API route.
 */

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * Custom error class for authentication failures.
 * OOSE Concept: Abstraction — custom errors provide meaningful context.
 */
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthenticationError'
  }
}

export class SupabaseFactory {
  /**
   * Factory Pattern: Creates a server-side Supabase client.
   * Encapsulates the repetitive cookie handling boilerplate.
   * 
   * This eliminates the need for every API route to manually
   * configure cookies, reducing code duplication significantly.
   */
  static async createServerSupabase() {
    const cookieStore = await cookies()
    return createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Swallow errors when called from Server Components
            }
          },
        },
      }
    )
  }

  /**
   * Convenience: Create server client and verify session in one call.
   * Returns both the client and authenticated session.
   * Throws if not authenticated.
   */
  static async createAuthenticatedServerSupabase() {
    const supabase = await this.createServerSupabase()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      throw new AuthenticationError('No active session — user is not authenticated')
    }

    return { supabase, session }
  }

  /**
   * Factory Pattern: Creates an admin-level Supabase client
   * Bypasses Row Level Security (RLS) entirely by using the Service Role Key.
   */
  static getServiceSupabase() {
    return createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
  }
}
