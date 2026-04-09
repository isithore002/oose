/**
 * OOSE Concept: Service Layer (Separation of Concerns)
 * 
 * BookingService encapsulates all business logic related to bookings.
 * It coordinates between repositories and domain models.
 * 
 * This is a key OOSE concept: the Service Layer sits between the
 * presentation layer (API routes) and the data layer (repositories).
 * It contains the "use cases" of the system.
 * 
 * Design Patterns Used:
 * - Service Layer: Business logic coordination
 * - Dependency Injection: Repositories are injected via constructor
 * - Observer Pattern: Event emission for notifications (see EventBus)
 */

import { Booking, BookingStatus } from '../models'
import { IBookingRepository } from '../repositories/IBookingRepository'
import { ITrainRepository } from '../repositories/ITrainRepository'
import { EventBus, BookingEvent } from '../events/EventBus'

export class BookingService {
  /**
   * OOSE Concept: Dependency Injection (Constructor Injection)
   * 
   * Instead of creating repositories internally, they are injected.
   * This makes the service testable and follows the
   * Dependency Inversion Principle (DIP).
   */
  constructor(
    private bookingRepository: IBookingRepository,
    private trainRepository: ITrainRepository,
    private eventBus: EventBus
  ) {}

  /**
   * Use Case: Create a new booking.
   * 
   * Orchestrates the booking workflow:
   * 1. Generate PNR
   * 2. Create booking record
   * 3. Decrement available seats on the train
   * 4. Emit event for observers (notifications, logging, etc.)
   */
  async createBooking(params: {
    userId: string
    trainId: string
    journeyDate: string
    passengerName: string
    passengerAge: number
    passengerGender: string
    totalFare: number
    seatNumber?: string
    status?: BookingStatus
  }): Promise<Booking> {
    // Verify train exists and has seats
    const train = await this.trainRepository.findById(params.trainId)
    if (!train) throw new Error('Train not found')
    if (!train.hasAvailableSeats()) throw new Error('No available seats')

    // Generate unique PNR using domain logic
    const pnr = Booking.generatePNR()

    // Persist booking through repository so it is available for later seat checks
    const booking = await this.bookingRepository.create({
      user_id: params.userId,
      train_id: params.trainId,
      journey_date: params.journeyDate,
      status: params.status ?? 'waiting',
      passenger_name: params.passengerName,
      passenger_age: params.passengerAge,
      passenger_gender: params.passengerGender,
      pnr,
      total_fare: params.totalFare,
      seat_number: params.seatNumber,
    })

    // Observer Pattern: Emit event for side effects
    this.eventBus.emit('booking:created', {
      booking,
      train,
    } as BookingEvent)

    return booking
  }

  /**
   * Use Case: Cancel a booking.
   * 
   * Validates domain rules via the Booking model,
   * then orchestrates the cancellation workflow.
   */
  async cancelBooking(bookingId: string, userId: string): Promise<{ success: boolean; refundAmount: number }> {
    const booking = await this.bookingRepository.findById(bookingId)
    if (!booking) throw new Error('Booking not found')

    // Authorization check
    if (booking.userId !== userId) {
      throw new Error('Unauthorized: you do not own this booking')
    }

    // Domain validation (encapsulated in Booking model)
    if (!booking.isCancellable) {
      throw new Error(
        booking.status === 'cancelled'
          ? 'Booking is already cancelled'
          : 'Cannot cancel past journeys'
      )
    }

    // Calculate refund using domain logic
    const refundAmount = booking.calculateRefund()

    // Transition state (validates via State Pattern)
    booking.transitionTo('cancelled')

    // Persist changes
    await this.bookingRepository.updateStatus(bookingId, 'cancelled')
    await this.trainRepository.incrementSeats(booking.trainId)

    // Observer Pattern: Emit event
    this.eventBus.emit('booking:cancelled', {
      booking,
      refundAmount,
    } as BookingEvent)

    return { success: true, refundAmount }
  }

  /**
   * Use Case: Get all bookings for a user (My Tickets).
   */
  async getUserBookings(userId: string): Promise<Booking[]> {
    return this.bookingRepository.findByUserId(userId)
  }

  /**
   * Use Case: Get all bookings (for agent portal).
   */
  async getAllBookings(pnrFilter?: string): Promise<Booking[]> {
    if (pnrFilter) {
      const booking = await this.bookingRepository.findByPnr(pnrFilter)
      return booking ? [booking] : []
    }
    return this.bookingRepository.findAll()
  }

  /**
   * Use Case: Confirm a booking after successful payment.
   */
  async confirmBooking(bookingId: string): Promise<void> {
    const booking = await this.bookingRepository.findById(bookingId)
    if (!booking) throw new Error('Booking not found')

    booking.transitionTo('confirmed')
    await this.trainRepository.decrementSeats(booking.trainId)
    await this.bookingRepository.updateStatus(bookingId, 'confirmed')

    this.eventBus.emit('booking:confirmed', { booking } as BookingEvent)
  }
}
