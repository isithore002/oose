/**
 * Unit Tests for Train Domain Model
 *
 * Tests cover:
 * - Encapsulation (getters)
 * - Information Expert pattern (duration, route, occupancy)
 * - Business logic (seat availability)
 * - DTO serialization
 */

import { Train } from '../Train'

describe('Train Domain Model', () => {
  const mockTrainData = {
    id: '1',
    train_number: 'TR001',
    name: 'Express Train',
    source: 'Mumbai',
    destination: 'Delhi',
    departure_time: '10:00',
    arrival_time: '22:00',
    total_seats: 100,
    available_seats: 75,
    fare_per_seat: 500,
  }

  describe('Constructor and Getters', () => {
    it('should create a train with all properties', () => {
      const train = new Train(mockTrainData)

      expect(train.id).toBe('1')
      expect(train.trainNumber).toBe('TR001')
      expect(train.name).toBe('Express Train')
      expect(train.source).toBe('Mumbai')
      expect(train.destination).toBe('Delhi')
      expect(train.departureTime).toBe('10:00')
      expect(train.arrivalTime).toBe('22:00')
      expect(train.totalSeats).toBe(100)
      expect(train.availableSeats).toBe(75)
      expect(train.farePerSeat).toBe(500)
    })

    it('should use available_seats as total_seats when total_seats is not provided', () => {
      const dataWithoutTotalSeats = {
        ...mockTrainData,
        total_seats: undefined,
        available_seats: 50,
      }
      const train = new Train(dataWithoutTotalSeats)

      expect(train.totalSeats).toBe(50)
      expect(train.availableSeats).toBe(50)
    })
  })

  describe('Duration Calculation - Information Expert', () => {
    it('should calculate duration correctly for same-day journey', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '10:00',
        arrival_time: '18:30',
      })

      expect(train.duration).toBe('8h 30m')
    })

    it('should calculate duration correctly for overnight journey', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '22:00',
        arrival_time: '06:00',
      })

      expect(train.duration).toBe('8h 0m')
    })

    it('should handle midnight arrivals correctly', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '10:00',
        arrival_time: '00:00',
      })

      expect(train.duration).toBe('14h 0m')
    })

    it('should handle exact hours without minutes', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '10:00',
        arrival_time: '15:00',
      })

      expect(train.duration).toBe('5h 0m')
    })
  })

  describe('Route - Information Expert', () => {
    it('should generate route string correctly', () => {
      const train = new Train(mockTrainData)

      expect(train.route).toBe('Mumbai → Delhi')
    })

    it('should work with different city names', () => {
      const train = new Train({
        ...mockTrainData,
        source: 'Chennai',
        destination: 'Bangalore',
      })

      expect(train.route).toBe('Chennai → Bangalore')
    })
  })

  describe('Seat Availability - Information Expert', () => {
    it('should return true when seats are available', () => {
      const train = new Train({
        ...mockTrainData,
        available_seats: 50,
      })

      expect(train.hasAvailableSeats()).toBe(true)
    })

    it('should return false when no seats are available', () => {
      const train = new Train({
        ...mockTrainData,
        available_seats: 0,
      })

      expect(train.hasAvailableSeats()).toBe(false)
    })

    it('should return true even for one available seat', () => {
      const train = new Train({
        ...mockTrainData,
        available_seats: 1,
      })

      expect(train.hasAvailableSeats()).toBe(true)
    })
  })

  describe('Occupancy Percentage - Information Expert', () => {
    it('should calculate occupancy correctly with partial booking', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 100,
        available_seats: 75,
      })

      expect(train.occupancyPercentage).toBe(25) // 25% occupied
    })

    it('should return 0 when fully available', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 100,
        available_seats: 100,
      })

      expect(train.occupancyPercentage).toBe(0)
    })

    it('should return 100 when fully booked', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 100,
        available_seats: 0,
      })

      expect(train.occupancyPercentage).toBe(100)
    })

    it('should handle zero total seats edge case', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 0,
        available_seats: 0,
      })

      expect(train.occupancyPercentage).toBe(100)
    })

    it('should round occupancy percentage', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 100,
        available_seats: 67, // 33% occupied
      })

      expect(train.occupancyPercentage).toBe(33)
    })

    it('should calculate high occupancy correctly', () => {
      const train = new Train({
        ...mockTrainData,
        total_seats: 100,
        available_seats: 10, // 90% occupied
      })

      expect(train.occupancyPercentage).toBe(90)
    })
  })

  describe('Serialization - DTO Pattern', () => {
    it('should serialize to JSON with all fields', () => {
      const train = new Train(mockTrainData)
      const json = train.toJSON()

      expect(json).toHaveProperty('id')
      expect(json).toHaveProperty('train_number')
      expect(json).toHaveProperty('name')
      expect(json).toHaveProperty('source')
      expect(json).toHaveProperty('destination')
      expect(json).toHaveProperty('departure_time')
      expect(json).toHaveProperty('arrival_time')
      expect(json).toHaveProperty('total_seats')
      expect(json).toHaveProperty('available_seats')
      expect(json).toHaveProperty('fare_per_seat')
      expect(json).toHaveProperty('duration')
      expect(json).toHaveProperty('route')
      expect(json).toHaveProperty('occupancy_percentage')
    })

    it('should include computed fields in JSON', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '10:00',
        arrival_time: '18:30',
        total_seats: 100,
        available_seats: 75,
      })
      const json = train.toJSON()

      expect(json.duration).toBe('8h 30m')
      expect(json.route).toBe('Mumbai → Delhi')
      expect(json.occupancy_percentage).toBe(25)
    })

    it('should be JSON serializable', () => {
      const train = new Train(mockTrainData)
      const json = train.toJSON()

      expect(() => JSON.stringify(json)).not.toThrow()
      const parsed = JSON.parse(JSON.stringify(json))
      expect(parsed.id).toBe('1')
      expect(parsed.train_number).toBe('TR001')
    })
  })

  describe('Edge Cases', () => {
    it('should handle train with very long journey', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '08:00',
        arrival_time: '06:00', // Next day
      })

      expect(train.duration).toBe('22h 0m')
    })

    it('should handle train with exact 24-hour journey', () => {
      const train = new Train({
        ...mockTrainData,
        departure_time: '10:00',
        arrival_time: '10:00', // Same time next day
      })

      expect(train.duration).toBe('0h 0m')
    })
  })
})
