/**
 * Unit Tests for Booking Domain Model
 *
 * Tests cover:
 * - State Pattern (status transitions)
 * - Business logic (refund calculation, cancellation policy)
 * - Information Expert pattern
 * - PNR generation
 */

import { Booking, BookingStatus } from '../Booking'

describe('Booking Domain Model', () => {
  const mockBookingData = {
    id: '1',
    pnr: 'PNR123ABC',
    user_id: 'user-1',
    train_id: 'train-1',
    status: 'confirmed' as BookingStatus,
    journey_date: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(), // 72 hours from now
    total_fare: 1000,
    passenger_name: 'John Doe',
    passenger_age: 30,
    passenger_gender: 'Male',
    seat_number: 'A1',
    created_at: new Date().toISOString(),
    trains: {
      name: 'Express Train',
      train_number: 'TR001',
      source: 'Mumbai',
      destination: 'Delhi',
      departure_time: '10:00',
      arrival_time: '22:00',
    },
  }

  describe('Constructor and Getters', () => {
    it('should create a booking with all properties', () => {
      const booking = new Booking(mockBookingData)

      expect(booking.id).toBe('1')
      expect(booking.pnr).toBe('PNR123ABC')
      expect(booking.userId).toBe('user-1')
      expect(booking.trainId).toBe('train-1')
      expect(booking.status).toBe('confirmed')
      expect(booking.totalFare).toBe(1000)
      expect(booking.passengerName).toBe('John Doe')
      expect(booking.passengerAge).toBe(30)
      expect(booking.passengerGender).toBe('Male')
      expect(booking.seatNumber).toBe('A1')
    })

    it('should handle optional fields with defaults', () => {
      const minimalData = {
        ...mockBookingData,
        passenger_age: undefined,
        passenger_gender: undefined,
        seat_number: undefined,
      }
      const booking = new Booking(minimalData)

      expect(booking.passengerAge).toBe(0)
      expect(booking.passengerGender).toBe('Other')
      expect(booking.seatNumber).toBeNull()
    })
  })

  describe('State Pattern - Status Transitions', () => {
    it('should allow valid transitions from pending', () => {
      const booking = new Booking({ ...mockBookingData, status: 'pending' })

      expect(booking.canTransitionTo('confirmed')).toBe(true)
      expect(booking.canTransitionTo('cancelled')).toBe(true)
      expect(booking.canTransitionTo('waiting')).toBe(true)
    })

    it('should allow valid transitions from waiting', () => {
      const booking = new Booking({ ...mockBookingData, status: 'waiting' })

      expect(booking.canTransitionTo('confirmed')).toBe(true)
      expect(booking.canTransitionTo('cancelled')).toBe(true)
      expect(booking.canTransitionTo('pending')).toBe(false)
    })

    it('should allow valid transitions from confirmed', () => {
      const booking = new Booking({ ...mockBookingData, status: 'confirmed' })

      expect(booking.canTransitionTo('cancelled')).toBe(true)
      expect(booking.canTransitionTo('pending')).toBe(false)
      expect(booking.canTransitionTo('waiting')).toBe(false)
    })

    it('should not allow transitions from cancelled (terminal state)', () => {
      const booking = new Booking({ ...mockBookingData, status: 'cancelled' })

      expect(booking.canTransitionTo('confirmed')).toBe(false)
      expect(booking.canTransitionTo('pending')).toBe(false)
      expect(booking.canTransitionTo('waiting')).toBe(false)
    })

    it('should successfully transition to valid status', () => {
      const booking = new Booking({ ...mockBookingData, status: 'pending' })

      booking.transitionTo('confirmed')
      expect(booking.status).toBe('confirmed')
    })

    it('should throw error on invalid transition', () => {
      const booking = new Booking({ ...mockBookingData, status: 'cancelled' })

      expect(() => booking.transitionTo('confirmed')).toThrow(
        'Invalid status transition: cancelled → confirmed'
      )
    })
  })

  describe('Cancellation Policy - Information Expert', () => {
    it('should be cancellable when confirmed and journey is in future', () => {
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: futureDate,
      })

      expect(booking.isCancellable).toBe(true)
    })

    it('should not be cancellable when already cancelled', () => {
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'cancelled',
        journey_date: futureDate,
      })

      expect(booking.isCancellable).toBe(false)
    })

    it('should not be cancellable when journey is in past', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: pastDate,
      })

      expect(booking.isCancellable).toBe(false)
      expect(booking.isJourneyPast).toBe(true)
    })

    it('should not be cancellable when status is pending', () => {
      const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'pending',
        journey_date: futureDate,
      })

      expect(booking.isCancellable).toBe(false)
    })
  })

  describe('Refund Calculation - Information Expert', () => {
    it('should calculate 100% refund when >48 hours before journey', () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 60 * 1000).toISOString() // 60 hours
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: futureDate,
        total_fare: 1000,
      })

      expect(booking.calculateRefund()).toBe(1000)
    })

    it('should calculate 75% refund when 24-48 hours before journey', () => {
      const futureDate = new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString() // 30 hours
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: futureDate,
        total_fare: 1000,
      })

      expect(booking.calculateRefund()).toBe(750)
    })

    it('should calculate 50% refund when <24 hours before journey', () => {
      const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString() // 12 hours
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: futureDate,
        total_fare: 1000,
      })

      expect(booking.calculateRefund()).toBe(500)
    })

    it('should return 0 refund when not cancellable', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: pastDate,
        total_fare: 1000,
      })

      expect(booking.calculateRefund()).toBe(0)
    })

    it('should return 0 refund when already cancelled', () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'cancelled',
        journey_date: futureDate,
        total_fare: 1000,
      })

      expect(booking.calculateRefund()).toBe(0)
    })
  })

  describe('PNR Generation - Factory Method', () => {
    it('should generate unique PNR', () => {
      const pnr1 = Booking.generatePNR()
      const pnr2 = Booking.generatePNR()

      expect(pnr1).toMatch(/^PNR[A-Z0-9]{8}$/)
      expect(pnr2).toMatch(/^PNR[A-Z0-9]{8}$/)
      expect(pnr1).not.toBe(pnr2) // Should be different
    })

    it('should generate PNR starting with "PNR"', () => {
      const pnr = Booking.generatePNR()
      expect(pnr.startsWith('PNR')).toBe(true)
    })
  })

  describe('Serialization - DTO Pattern', () => {
    it('should serialize to JSON with all fields', () => {
      const booking = new Booking(mockBookingData)
      const json = booking.toJSON()

      expect(json).toHaveProperty('id')
      expect(json).toHaveProperty('pnr')
      expect(json).toHaveProperty('user_id')
      expect(json).toHaveProperty('train_id')
      expect(json).toHaveProperty('status')
      expect(json).toHaveProperty('journey_date')
      expect(json).toHaveProperty('total_fare')
      expect(json).toHaveProperty('passenger_name')
      expect(json).toHaveProperty('passenger_age')
      expect(json).toHaveProperty('passenger_gender')
      expect(json).toHaveProperty('seat_number')
      expect(json).toHaveProperty('created_at')
      expect(json).toHaveProperty('trains')
      expect(json).toHaveProperty('is_cancellable')
      expect(json).toHaveProperty('refund_amount')
    })

    it('should include computed fields in JSON', () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 60 * 1000).toISOString()
      const booking = new Booking({
        ...mockBookingData,
        status: 'confirmed',
        journey_date: futureDate,
        total_fare: 1000,
      })
      const json = booking.toJSON()

      expect(json.is_cancellable).toBe(true)
      expect(json.refund_amount).toBe(1000)
    })
  })
})
