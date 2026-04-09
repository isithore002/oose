/**
 * Real-Time Seat Updates Service
 *
 * OOSE Concepts:
 * - Observer Pattern: Real-time updates via Supabase Realtime
 * - Singleton Pattern: Single instance per application
 * - Event-Driven Architecture: Subscribe to database changes
 *
 * This service uses Supabase Realtime to broadcast seat availability
 * changes to all connected clients in real-time.
 *
 * Alternative: Socket.io implementation is provided in socket-server.ts
 */

import { createClient, RealtimeChannel } from '@supabase/supabase-js'

export type SeatUpdatePayload = {
  trainId: string
  date: string
  availableSeats: number
  totalSeats: number
  occupancyPercentage: number
  timestamp: string
}

export type SeatUpdateCallback = (payload: SeatUpdatePayload) => void

export class RealtimeSeatsService {
  private static instance: RealtimeSeatsService | null = null
  private supabaseClient: ReturnType<typeof createClient>
  private channels: Map<string, RealtimeChannel> = new Map()
  private subscriptions: Map<string, SeatUpdateCallback[]> = new Map()

  private constructor() {
    // Initialize Supabase client for realtime
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    this.supabaseClient = createClient(supabaseUrl, supabaseKey, {
      realtime: {
        params: {
          eventsPerSecond: 10, // Rate limit for realtime messages
        },
      },
    })
  }

  /**
   * Singleton pattern: Get the single instance
   */
  static getInstance(): RealtimeSeatsService {
    if (!RealtimeSeatsService.instance) {
      RealtimeSeatsService.instance = new RealtimeSeatsService()
    }
    return RealtimeSeatsService.instance
  }

  /**
   * Subscribe to seat updates for a specific train
   *
   * Usage:
   * const service = RealtimeSeatsService.getInstance()
   * const unsubscribe = service.subscribeTo TrainSeats('train-123', (update) => {
   *   console.log(`Seats available: ${update.availableSeats}`)
   *   // Update UI here
   * })
   *
   * // Later: unsubscribe()
   */
  subscribeToTrainSeats(
    trainId: string,
    callback: SeatUpdateCallback
  ): () => void {
    const channelName = `train-seats:${trainId}`

    // Add callback to subscriptions
    const callbacks = this.subscriptions.get(trainId) || []
    callbacks.push(callback)
    this.subscriptions.set(trainId, callbacks)

    // Create channel if it doesn't exist
    if (!this.channels.has(channelName)) {
      const channel = this.supabaseClient.channel(channelName)

      // Listen for database changes on bookings table
      channel
        .on(
          'postgres_changes',
          {
            event: '*', // INSERT, UPDATE, DELETE
            schema: 'public',
            table: 'bookings',
            filter: `train_id=eq.${trainId}`,
          },
          async (payload) => {
            // When a booking changes, fetch updated seat availability
            await this.handleBookingChange(trainId)
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`Subscribed to seat updates for train ${trainId}`)
          }
        })

      this.channels.set(channelName, channel)
    }

    // Return unsubscribe function
    return () => {
      const callbacks = this.subscriptions.get(trainId) || []
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }

      // If no more callbacks, unsubscribe and remove channel
      if (callbacks.length === 0) {
        const channel = this.channels.get(channelName)
        if (channel) {
          channel.unsubscribe()
          this.channels.delete(channelName)
        }
        this.subscriptions.delete(trainId)
      }
    }
  }

  /**
   * Handle booking change and notify subscribers
   */
  private async handleBookingChange(trainId: string) {
    try {
      // Fetch updated train data
      const { data: train } = await this.supabaseClient
        .from('trains')
        .select('available_seats, total_seats')
        .eq('id', trainId)
        .single<{ available_seats: number; total_seats: number }>()

      if (!train) return

      const occupancyPercentage = Math.round(
        ((train.total_seats - train.available_seats) / train.total_seats) * 100
      )

      const update: SeatUpdatePayload = {
        trainId,
        date: new Date().toISOString().split('T')[0],
        availableSeats: train.available_seats,
        totalSeats: train.total_seats,
        occupancyPercentage,
        timestamp: new Date().toISOString(),
      }

      // Notify all subscribers
      const callbacks = this.subscriptions.get(trainId) || []
      callbacks.forEach((callback) => callback(update))
    } catch (error) {
      console.error(`Failed to handle booking change for train ${trainId}:`, error)
    }
  }

  /**
   * Broadcast custom seat update (for manual updates)
   */
  async broadcastSeatUpdate(payload: SeatUpdatePayload) {
    const callbacks = this.subscriptions.get(payload.trainId) || []
    callbacks.forEach((callback) => callback(payload))
  }

  /**
   * Unsubscribe all and cleanup
   */
  cleanup() {
    this.channels.forEach((channel) => channel.unsubscribe())
    this.channels.clear()
    this.subscriptions.clear()
  }
}

/**
 * React Hook for subscribing to seat updates
 *
 * Usage in a React component:
 *
 * import { useRealtimeSeats } from '@/lib/realtime/RealtimeSeatsService'
 *
 * function TrainCard({ trainId }) {
 *   const seatUpdate = useRealtimeSeats(trainId)
 *
 *   return (
 *     <div>
 *       <p>Available: {seatUpdate?.availableSeats || 'Loading...'}</p>
 *       <p>Occupancy: {seatUpdate?.occupancyPercentage}%</p>
 *     </div>
 *   )
 * }
 */
export function useRealtimeSeats(trainId: string | null) {
  if (typeof window === 'undefined') return null // SSR guard

  const [seatUpdate, setSeatUpdate] = React.useState<SeatUpdatePayload | null>(
    null
  )

  React.useEffect(() => {
    if (!trainId) return

    const service = RealtimeSeatsService.getInstance()
    const unsubscribe = service.subscribeToTrainSeats(trainId, (update) => {
      setSeatUpdate(update)
    })

    return unsubscribe
  }, [trainId])

  return seatUpdate
}

// Import React for the hook
import React from 'react'

/**
 * Export convenience function to get service instance
 */
export const getRealtimeSeatsService = RealtimeSeatsService.getInstance
