/**
 * Integration Tests for BookingService
 *
 * Tests cover:
 * - Booking creation workflow
 * - Booking cancellation with refunds
 * - Business rule enforcement
 * - Event emission (Observer pattern)
 * - Repository integration
 */

import { BookingService } from '../BookingService'
import { Booking, BookingStatus, Train } from '../../models'
import { IBookingRepository } from '../../repositories/IBookingRepository'
import { ITrainRepository } from '../../repositories/ITrainRepository'
import { EventBus, EventMap } from '../../events/EventBus'

// Mock implementations
class MockBookingRepository implements IBookingRepository {
  private bookings: Booking[] = []
  private nextId = 1

  async findById(id: string): Promise<Booking | null> {
    return this.bookings.find(b => b.id === id) || null
  }

  async findByUserId(userId: string): Promise<Booking[]> {
    return this.bookings.filter(b => b.userId === userId)
  }

  async findByPnr(pnr: string): Promise<Booking | null> {
    return this.bookings.find(b => b.pnr === pnr) || null
  }

  async findAll(): Promise<Booking[]> {
    return [...this.bookings]
  }

  async create(data: {
    user_id: string
    train_id: string
    journey_date: string
    passenger_name: string
    passenger_age: number
    passenger_gender: string
    pnr: string
    total_fare: number
    seat_number?: string
    status: BookingStatus
  }): Promise<Booking> {
    const booking = new Booking({
      id: String(this.nextId++),
      pnr: data.pnr,
      user_id: data.user_id,
      train_id: data.train_id,
      status: data.status,
      journey_date: data.journey_date,
      total_fare: data.total_fare,
      passenger_name: data.passenger_name,
      passenger_age: data.passenger_age,
      passenger_gender: data.passenger_gender,
      seat_number: data.seat_number,
      created_at: new Date().toISOString(),
    })
    this.bookings.push(booking)
    return booking
  }

  async updateStatus(bookingId: string, status: BookingStatus): Promise<void> {
    const booking = await this.findById(bookingId)
    if (booking) {
      // Create new booking with updated status
      const index = this.bookings.findIndex(b => b.id === bookingId)
      if (index !== -1) {
        this.bookings[index] = new Booking({
          ...booking.toJSON(),
          status,
        })
      }
    }
  }

  async getBookingsWithTrainDetails(userId: string): Promise<Booking[]> {
    return this.findByUserId(userId)
  }

  reset() {
    this.bookings = []
    this.nextId = 1
  }
}

class MockTrainRepository implements ITrainRepository {
  private trains: Train[] = []
  private seatChanges: { operation: 'increment' | 'decrement'; trainId: string }[] = []

  constructor() {
    // Add a default train for testing
    this.trains.push(new Train({
      id: 'train-1',
      train_number: 'TR001',
      name: 'Express Train',
      source: 'Mumbai',
      destination: 'Delhi',
      departure_time: '10:00',
      arrival_time: '22:00',
      total_seats: 100,
      available_seats: 50,
      fare_per_seat: 1000,
    }))
  }

  async findAll(): Promise<Train[]> {
    return [...this.trains]
  }

  async findById(id: string): Promise<Train | null> {
    return this.trains.find(t => t.id === id) || null
  }

  async search(source: string, destination: string): Promise<Train[]> {
    return this.trains.filter(
      t => t.source === source && t.destination === destination
    )
  }

  async create(data: any): Promise<Train> {
    const train = new Train({
      id: String(this.trains.length + 1),
      ...data,
    })
    this.trains.push(train)
    return train
  }

  async decrementSeats(trainId: string): Promise<void> {
    this.seatChanges.push({ operation: 'decrement', trainId })
  }

  async incrementSeats(trainId: string): Promise<void> {
    this.seatChanges.push({ operation: 'increment', trainId })
  }

  getSeatChanges() {
    return [...this.seatChanges]
  }

  reset() {
    this.trains = this.trains.slice(0, 1) // Keep default train
    this.seatChanges = []
  }
}

describe('BookingService Integration Tests', () => {
  let bookingService: BookingService
  let mockBookingRepo: MockBookingRepository
  let mockTrainRepo: MockTrainRepository
  let eventBus: EventBus

  beforeEach(() => {
    mockBookingRepo = new MockBookingRepository()
    mockTrainRepo = new MockTrainRepository()
    eventBus = new EventBus()
    bookingService = new BookingService(mockBookingRepo, mockTrainRepo, eventBus)
  })

  afterEach(() => {
    eventBus.clear()
    mockBookingRepo.reset()
    mockTrainRepo.reset()
  })

  describe('createBooking', () => {
    it('should create a booking successfully', async () => {
      const bookingData = {
        userId: 'user-1',
        trainId: 'train-1',
        journeyDate: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'Male',
        totalFare: 1000,
        seatNumber: 'A1',
        status: 'waiting' as BookingStatus,
      }

      const booking = await bookingService.createBooking(bookingData)

      expect(booking).toBeDefined()
      expect(booking.userId).toBe('user-1')
      expect(booking.trainId).toBe('train-1')
      expect(booking.passengerName).toBe('John Doe')
      expect(booking.totalFare).toBe(1000)
      expect(booking.pnr).toMatch(/^PNR[A-Z0-9]{8}$/)
    })

    it('should throw error when train not found', async () => {
      const bookingData = {
        userId: 'user-1',
        trainId: 'non-existent-train',
        journeyDate: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'Male',
        totalFare: 1000,
      }

      await expect(bookingService.createBooking(bookingData)).rejects.toThrow('Train not found')
    })

    it('should decrement train seats after booking', async () => {
      const bookingData = {
        userId: 'user-1',
        trainId: 'train-1',
        journeyDate: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'Male',
        totalFare: 1000,
      }

      await bookingService.createBooking(bookingData)

      const seatChanges = mockTrainRepo.getSeatChanges()
      expect(seatChanges).toHaveLength(1)
      expect(seatChanges[0]).toEqual({
        operation: 'decrement',
        trainId: 'train-1',
      })
    })

    it('should emit booking:created event', async () => {
      const eventHandler = jest.fn()
      eventBus.on('booking:created', eventHandler)

      const bookingData = {
        userId: 'user-1',
        trainId: 'train-1',
        journeyDate: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        passengerName: 'John Doe',
        passengerAge: 30,
        passengerGender: 'Male',
        totalFare: 1000,
      }

      await bookingService.createBooking(bookingData)

      // Wait for async event handlers
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(eventHandler).toHaveBeenCalled()
      const eventData = eventHandler.mock.calls[0][0]
      expect(eventData.booking).toBeDefined()
      expect(eventData.train).toBeDefined()
    })
  })

  describe('cancelBooking', () => {
    it('should cancel a booking successfully', async () => {
      // Create a booking first
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: futureDate,
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      const result = await bookingService.cancelBooking(booking.id, 'user-1')

      expect(result.success).toBe(true)
      expect(result.refundAmount).toBeGreaterThan(0)
    })

    it('should throw error when booking not found', async () => {
      await expect(
        bookingService.cancelBooking('non-existent', 'user-1')
      ).rejects.toThrow('Booking not found')
    })

    it('should throw error when user is not the owner', async () => {
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: futureDate,
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await expect(
        bookingService.cancelBooking(booking.id, 'different-user')
      ).rejects.toThrow('Unauthorized')
    })

    it('should throw error when booking is not cancellable', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: pastDate,
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await expect(
        bookingService.cancelBooking(booking.id, 'user-1')
      ).rejects.toThrow('Cannot cancel past journeys')
    })

    it('should increment train seats after cancellation', async () => {
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: futureDate,
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await bookingService.cancelBooking(booking.id, 'user-1')

      const seatChanges = mockTrainRepo.getSeatChanges()
      expect(seatChanges).toHaveLength(1)
      expect(seatChanges[0]).toEqual({
        operation: 'increment',
        trainId: 'train-1',
      })
    })

    it('should emit booking:cancelled event', async () => {
      const eventHandler = jest.fn()
      eventBus.on('booking:cancelled', eventHandler)

      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: futureDate,
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await bookingService.cancelBooking(booking.id, 'user-1')

      // Wait for async event handlers
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(eventHandler).toHaveBeenCalled()
      const eventData = eventHandler.mock.calls[0][0]
      expect(eventData.booking).toBeDefined()
      expect(eventData.refundAmount).toBeDefined()
    })
  })

  describe('getUserBookings', () => {
    it('should return all bookings for a user', async () => {
      await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'Jane Doe',
        passenger_age: 25,
        passenger_gender: 'Female',
        pnr: 'PNR456',
        total_fare: 1500,
        status: 'waiting',
      })

      const bookings = await bookingService.getUserBookings('user-1')

      expect(bookings).toHaveLength(2)
      expect(bookings[0].userId).toBe('user-1')
      expect(bookings[1].userId).toBe('user-1')
    })

    it('should return empty array for user with no bookings', async () => {
      const bookings = await bookingService.getUserBookings('user-without-bookings')

      expect(bookings).toHaveLength(0)
    })
  })

  describe('getAllBookings', () => {
    it('should return all bookings when no filter is provided', async () => {
      await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      await mockBookingRepo.create({
        user_id: 'user-2',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'Jane Doe',
        passenger_age: 25,
        passenger_gender: 'Female',
        pnr: 'PNR456',
        total_fare: 1500,
        status: 'waiting',
      })

      const bookings = await bookingService.getAllBookings()

      expect(bookings).toHaveLength(2)
    })

    it('should filter bookings by PNR', async () => {
      await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'confirmed',
      })

      const bookings = await bookingService.getAllBookings('PNR123')

      expect(bookings).toHaveLength(1)
      expect(bookings[0].pnr).toBe('PNR123')
    })
  })

  describe('confirmBooking', () => {
    it('should confirm a booking successfully', async () => {
      const eventHandler = jest.fn()
      eventBus.on('booking:confirmed', eventHandler)

      const booking = await mockBookingRepo.create({
        user_id: 'user-1',
        train_id: 'train-1',
        journey_date: new Date().toISOString(),
        passenger_name: 'John Doe',
        passenger_age: 30,
        passenger_gender: 'Male',
        pnr: 'PNR123',
        total_fare: 1000,
        status: 'waiting',
      })

      await bookingService.confirmBooking(booking.id)

      // Wait for async event handlers
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(eventHandler).toHaveBeenCalled()
    })

    it('should throw error when booking not found', async () => {
      await expect(
        bookingService.confirmBooking('non-existent')
      ).rejects.toThrow('Booking not found')
    })
  })
})
