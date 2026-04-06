/**
 * OOSE Concept: Observer Pattern — Concrete Observers
 * 
 * These are the concrete observer implementations that respond
 * to events emitted by the EventBus.
 * 
 * Each observer follows the Single Responsibility Principle:
 * - NotificationObserver: Sends emails/SMS
 * - LoggingObserver: Writes audit trail
 */

import { EventBus, BookingEvent } from './EventBus'
import { NotificationService, EmailNotificationStrategy, SMSNotificationStrategy } from '../services/NotificationService'

/**
 * Concrete Observer: Handles booking notifications.
 * 
 * Subscribes to booking events and sends notifications
 * using the Strategy Pattern (via NotificationService).
 */
export class NotificationObserver {
  private notificationService: NotificationService

  constructor() {
    this.notificationService = new NotificationService()
    this.notificationService.addStrategy(new EmailNotificationStrategy())
    this.notificationService.addStrategy(new SMSNotificationStrategy())
  }

  /**
   * Register this observer with the EventBus.
   */
  register(eventBus: EventBus): void {
    eventBus.on('booking:confirmed', this.handleBookingConfirmed.bind(this))
    eventBus.on('booking:cancelled', this.handleBookingCancelled.bind(this))
  }

  private async handleBookingConfirmed(event: BookingEvent): Promise<void> {
    const { booking, train } = event
    if (!train) return

    const data = NotificationService.buildNotificationData(
      booking,
      { name: train.name, source: train.source, destination: train.destination, departure_time: train.departureTime },
      { email: 'user@example.com' } // In production, fetch from user profile
    )

    const results = await this.notificationService.notifyAll(data)
    console.log('Notification results:', results)
  }

  private async handleBookingCancelled(event: BookingEvent): Promise<void> {
    console.log(`Booking ${event.booking.pnr} cancelled. Refund: ₹${event.refundAmount}`)
    // Could send cancellation notifications here
  }
}

/**
 * Concrete Observer: Handles audit logging.
 * 
 * Subscribes to all booking events and creates an audit trail.
 * Demonstrates Single Responsibility — this observer only logs.
 */
export class LoggingObserver {
  register(eventBus: EventBus): void {
    eventBus.on('booking:created', this.logBookingCreated.bind(this))
    eventBus.on('booking:confirmed', this.logBookingConfirmed.bind(this))
    eventBus.on('booking:cancelled', this.logBookingCancelled.bind(this))
  }

  private logBookingCreated(event: BookingEvent): void {
    console.log(`[AUDIT] Booking created: PNR=${event.booking.pnr}, Passenger=${event.booking.passengerName}`)
  }

  private logBookingConfirmed(event: BookingEvent): void {
    console.log(`[AUDIT] Booking confirmed: PNR=${event.booking.pnr}`)
  }

  private logBookingCancelled(event: BookingEvent): void {
    console.log(`[AUDIT] Booking cancelled: PNR=${event.booking.pnr}, Refund=₹${event.refundAmount}`)
  }
}
