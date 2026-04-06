/**
 * OOSE Concept: Observer Pattern (Event-Driven Architecture)
 * 
 * The EventBus implements the Observer/Publish-Subscribe pattern.
 * 
 * Components can emit events (publish) and other components can
 * subscribe to those events without direct coupling between them.
 * 
 * Benefits:
 * - Low Coupling: Event emitters don't know about listeners
 * - Open/Closed: New listeners can be added without modifying emitters
 * - Single Responsibility: Each observer handles one concern
 * 
 * Example Flow:
 *   BookingService.createBooking()
 *     → emits 'booking:created'
 *     → NotificationObserver handles email/SMS
 *     → LoggingObserver handles audit trail
 */

import { Booking, Train } from '../models'

// --- Event Types ---
export type BookingEvent = {
  booking: Booking
  train?: Train
  refundAmount?: number
}

export type EventMap = {
  'booking:created':    BookingEvent
  'booking:confirmed':  BookingEvent
  'booking:cancelled':  BookingEvent
  'payment:success':    { bookingId: string; paymentId: string; amount: number }
  'payment:failed':     { bookingId: string; error: string }
}

export type EventName = keyof EventMap

// --- Observer Interface ---
export type EventHandler<T> = (data: T) => void | Promise<void>

/**
 * EventBus: Central event dispatcher (Observer Pattern).
 * 
 * Uses Singleton pattern — there is one EventBus per application.
 */
export class EventBus {
  private static instance: EventBus | null = null
  private handlers: Map<string, EventHandler<any>[]> = new Map()

  /**
   * Singleton Pattern: Get the single EventBus instance.
   */
  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus()
    }
    return EventBus.instance
  }

  /**
   * Subscribe to an event (Observer Pattern: register observer).
   */
  on<K extends EventName>(event: K, handler: EventHandler<EventMap[K]>): void {
    const existing = this.handlers.get(event) || []
    existing.push(handler)
    this.handlers.set(event, existing)
  }

  /**
   * Unsubscribe from an event (Observer Pattern: remove observer).
   */
  off<K extends EventName>(event: K, handler: EventHandler<EventMap[K]>): void {
    const existing = this.handlers.get(event) || []
    this.handlers.set(
      event,
      existing.filter(h => h !== handler)
    )
  }

  /**
   * Emit an event (Observer Pattern: notify observers).
   * All registered handlers are called asynchronously.
   */
  emit<K extends EventName>(event: K, data: EventMap[K]): void {
    const handlers = this.handlers.get(event) || []
    handlers.forEach(handler => {
      // Fire and forget — errors in one observer don't affect others
      Promise.resolve(handler(data)).catch(err => {
        console.error(`EventBus handler error for '${event}':`, err)
      })
    })
  }

  /**
   * Get the count of registered handlers for an event.
   * Useful for testing.
   */
  listenerCount(event: EventName): number {
    return (this.handlers.get(event) || []).length
  }

  /**
   * Remove all handlers (useful for testing cleanup).
   */
  clear(): void {
    this.handlers.clear()
  }
}
