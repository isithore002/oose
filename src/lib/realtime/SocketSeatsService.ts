/**
 * Socket.IO WebSocket Server for Real-Time Seat Updates
 *
 * Alternative implementation using Socket.io for custom WebSocket server.
 * This is useful if you want more control over WebSocket logic or
 * if you're not using Supabase Realtime.
 *
 * OOSE Concepts:
 * - Observer Pattern: Clients subscribe to seat updates
 * - Event-Driven Architecture: Emit events on seat changes
 * - Singleton Pattern: Single Socket.IO server instance
 *
 * SETUP INSTRUCTIONS:
 * ====================
 *
 * 1. Create a custom server file (server.js or server.ts):
 *
 * ```ts
 * import { createServer } from 'http'
 * import { parse } from 'url'
 * import next from 'next'
 * import { Server } from 'socket.io'
 * import { SocketSeatsService } from './src/lib/realtime/SocketSeatsService'
 *
 * const dev = process.env.NODE_ENV !== 'production'
 * const app = next({ dev })
 * const handle = app.getRequestHandler()
 *
 * app.prepare().then(() => {
 *   const server = createServer((req, res) => {
 *     const parsedUrl = parse(req.url!, true)
 *     handle(req, res, parsedUrl)
 *   })
 *
 *   const io = new Server(server, {
 *     cors: {
 *       origin: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
 *       methods: ['GET', 'POST']
 *     }
 *   })
 *
 *   // Initialize Socket.IO service
 *   SocketSeatsService.initialize(io)
 *
 *   const PORT = process.env.PORT || 3000
 *   server.listen(PORT, () => {
 *     console.log(`> Ready on http://localhost:${PORT}`)
 *   })
 * })
 * ```
 *
 * 2. Update package.json scripts:
 * ```json
 * {
 *   "scripts": {
 *     "dev": "ts-node --project tsconfig.server.json server.ts",
 *     "build": "next build",
 *     "start": "NODE_ENV=production ts-node --project tsconfig.server.json server.ts"
 *   }
 * }
 * ```
 *
 * 3. Create tsconfig.server.json:
 * ```json
 * {
 *   "extends": "./tsconfig.json",
 *   "compilerOptions": {
 *     "module": "commonjs",
 *     "noEmit": false
 *   },
 *   "include": ["server.ts"]
 * }
 * ```
 */

import { Server, Socket } from 'socket.io'
import type { SeatUpdatePayload } from './RealtimeSeatsService'

export class SocketSeatsService {
  private static instance: SocketSeatsService | null = null
  private io: Server | null = null
  private roomSubscribers: Map<string, Set<string>> = new Map() // trainId -> Set of socket IDs

  private constructor() {}

  /**
   * Initialize the Socket.IO server
   * Call this once when starting your custom server
   */
  static initialize(io: Server): SocketSeatsService {
    if (!SocketSeatsService.instance) {
      SocketSeatsService.instance = new SocketSeatsService()
      SocketSeatsService.instance.io = io
      SocketSeatsService.instance.setupEventHandlers()
    }
    return SocketSeatsService.instance
  }

  /**
   * Get the initialized instance
   */
  static getInstance(): SocketSeatsService {
    if (!SocketSeatsService.instance || !SocketSeatsService.instance.io) {
      throw new Error('SocketSeatsService not initialized. Call initialize(io) first.')
    }
    return SocketSeatsService.instance
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupEventHandlers() {
    if (!this.io) return

    this.io.on('connection', (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`)

      // Handle client subscribing to train seat updates
      socket.on('subscribe:train', (trainId: string) => {
        this.handleSubscribe(socket, trainId)
      })

      // Handle client unsubscribing from train seat updates
      socket.on('unsubscribe:train', (trainId: string) => {
        this.handleUnsubscribe(socket, trainId)
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnect(socket)
      })

      // Heartbeat/ping for connection health
      socket.on('ping', () => {
        socket.emit('pong')
      })
    })
  }

  /**
   * Handle client subscription to train updates
   */
  private handleSubscribe(socket: Socket, trainId: string) {
    const roomName = `train:${trainId}`

    // Join the Socket.IO room
    socket.join(roomName)

    // Track subscription
    const subscribers = this.roomSubscribers.get(trainId) || new Set()
    subscribers.add(socket.id)
    this.roomSubscribers.set(trainId, subscribers)

    console.log(`Client ${socket.id} subscribed to train ${trainId}`)

    // Send current seat availability immediately
    this.sendCurrentSeatData(socket, trainId)
  }

  /**
   * Handle client unsubscription from train updates
   */
  private handleUnsubscribe(socket: Socket, trainId: string) {
    const roomName = `train:${trainId}`

    // Leave the Socket.IO room
    socket.leave(roomName)

    // Remove from tracking
    const subscribers = this.roomSubscribers.get(trainId)
    if (subscribers) {
      subscribers.delete(socket.id)
      if (subscribers.size === 0) {
        this.roomSubscribers.delete(trainId)
      }
    }

    console.log(`Client ${socket.id} unsubscribed from train ${trainId}`)
  }

  /**
   * Handle client disconnection
   */
  private handleDisconnect(socket: Socket) {
    console.log(`Client disconnected: ${socket.id}`)

    // Remove from all subscriptions
    this.roomSubscribers.forEach((subscribers, trainId) => {
      subscribers.delete(socket.id)
      if (subscribers.size === 0) {
        this.roomSubscribers.delete(trainId)
      }
    })
  }

  /**
   * Send current seat data to a specific client
   */
  private async sendCurrentSeatData(socket: Socket, trainId: string) {
    try {
      // Fetch current seat data from database
      // This requires database access - inject your repository here
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      )

      const { data: train } = await supabase
        .from('trains')
        .select('available_seats, total_seats')
        .eq('id', trainId)
        .single<{ available_seats: number; total_seats: number }>()

      if (train) {
        const payload: SeatUpdatePayload = {
          trainId,
          date: new Date().toISOString().split('T')[0],
          availableSeats: train.available_seats,
          totalSeats: train.total_seats,
          occupancyPercentage: Math.round(
            ((train.total_seats - train.available_seats) / train.total_seats) * 100
          ),
          timestamp: new Date().toISOString(),
        }

        socket.emit('seat:update', payload)
      }
    } catch (error) {
      console.error(`Failed to fetch seat data for train ${trainId}:`, error)
    }
  }

  /**
   * Broadcast seat update to all subscribers of a train
   * Call this from your booking service when seats change
   *
   * Usage:
   * const socketService = SocketSeatsService.getInstance()
   * socketService.broadcastSeatUpdate({
   *   trainId: 'train-123',
   *   availableSeats: 45,
   *   totalSeats: 100,
   *   occupancyPercentage: 55,
   *   date: '2026-04-10',
   *   timestamp: new Date().toISOString()
   * })
   */
  broadcastSeatUpdate(payload: SeatUpdatePayload) {
    if (!this.io) return

    const roomName = `train:${payload.trainId}`
    this.io.to(roomName).emit('seat:update', payload)

    console.log(`Broadcast seat update to room ${roomName}`, payload)
  }

  /**
   * Get number of clients subscribed to a train
   */
  getSubscriberCount(trainId: string): number {
    return this.roomSubscribers.get(trainId)?.size || 0
  }

  /**
   * Get all active train subscriptions
   */
  getActiveSubscriptions(): string[] {
    return Array.from(this.roomSubscribers.keys())
  }
}

/**
 * CLIENT-SIDE USAGE (React Hook)
 *
 * Create a hook in your components:
 *
 * ```tsx
 * import { useEffect, useState } from 'react'
 * import { io, Socket } from 'socket.io-client'
 * import type { SeatUpdatePayload } from '@/lib/realtime/RealtimeSeatsService'
 *
 * let socket: Socket | null = null
 *
 * function getSocket() {
 *   if (!socket) {
 *     socket = io(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')
 *   }
 *   return socket
 * }
 *
 * export function useSocketSeats(trainId: string | null) {
 *   const [seatUpdate, setSeatUpdate] = useState<SeatUpdatePayload | null>(null)
 *   const [isConnected, setIsConnected] = useState(false)
 *
 *   useEffect(() => {
 *     if (!trainId) return
 *
 *     const socket = getSocket()
 *
 *     const handleConnect = () => {
 *       setIsConnected(true)
 *       socket.emit('subscribe:train', trainId)
 *     }
 *
 *     const handleDisconnect = () => {
 *       setIsConnected(false)
 *     }
 *
 *     const handleSeatUpdate = (payload: SeatUpdatePayload) => {
 *       setSeatUpdate(payload)
 *     }
 *
 *     socket.on('connect', handleConnect)
 *     socket.on('disconnect', handleDisconnect)
 *     socket.on('seat:update', handleSeatUpdate)
 *
 *     if (socket.connected) {
 *       socket.emit('subscribe:train', trainId)
 *     }
 *
 *     return () => {
 *       socket.emit('unsubscribe:train', trainId)
 *       socket.off('connect', handleConnect)
 *       socket.off('disconnect', handleDisconnect)
 *       socket.off('seat:update', handleSeatUpdate)
 *     }
 *   }, [trainId])
 *
 *   return { seatUpdate, isConnected }
 * }
 * ```
 *
 * Use in component:
 * ```tsx
 * function TrainCard({ trainId }: { trainId: string }) {
 *   const { seatUpdate, isConnected } = useSocketSeats(trainId)
 *
 *   return (
 *     <div>
 *       <div>{isConnected ? '🟢 Live' : '🔴 Offline'}</div>
 *       <p>Available: {seatUpdate?.availableSeats ?? 'Loading...'}</p>
 *       <p>Occupancy: {seatUpdate?.occupancyPercentage}%</p>
 *     </div>
 *   )
 * }
 * ```
 */

/**
 * INTEGRATION WITH BOOKING SERVICE
 *
 * Emit seat updates when bookings are created or cancelled:
 *
 * ```ts
 * // In BookingService.ts
 * import { SocketSeatsService } from '@/lib/realtime/SocketSeatsService'
 *
 * async createBooking(...) {
 *   // ... create booking logic ...
 *
 *   // Broadcast seat update via WebSocket
 *   try {
 *     const socketService = SocketSeatsService.getInstance()
 *     socketService.broadcastSeatUpdate({
 *       trainId: params.trainId,
 *       availableSeats: train.availableSeats - 1,
 *       totalSeats: train.totalSeats,
 *       occupancyPercentage: ((train.totalSeats - train.availableSeats + 1) / train.totalSeats) * 100,
 *       date: params.journeyDate,
 *       timestamp: new Date().toISOString()
 *     })
 *   } catch (error) {
 *     console.log('WebSocket not initialized, skipping broadcast')
 *   }
 *
 *   return booking
 * }
 * ```
 */

export default SocketSeatsService
