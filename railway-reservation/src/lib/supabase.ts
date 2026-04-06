/**
 * OOSE Concept: Factory Pattern + Singleton Pattern
 * 
 * SupabaseClientFactory centralizes the creation of Supabase clients.
 * 
 * - Factory Pattern: The createServerSupabase() method encapsulates
 *   the complex creation logic for server-side Supabase clients.
 * - Singleton Pattern: The browser client is created once and reused.
 * - DRY Principle: Eliminates the repeated cookie boilerplate from
 *   every API route handler.
 * 
 * Previously, every API route had ~15 lines of identical Supabase
 * client creation code. This factory reduces that to a single call.
 * 
 * NOTE: Server-side factory methods are in a separate file (supabaseServer.ts)
 * to avoid importing 'next/headers' in client components.
 */

import { createBrowserClient } from '@supabase/ssr'

// --- Singleton Pattern: Browser client created once ---
let browserClientInstance: ReturnType<typeof createBrowserClient> | null = null

/**
 * Factory Pattern: Creates a browser-side Supabase client.
 * Uses Singleton to avoid creating multiple instances.
 */
function createBrowserSupabase() {
  if (!browserClientInstance) {
    browserClientInstance = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return browserClientInstance
}

// Default export for backward compatibility with client components
export const supabase = createBrowserSupabase()
