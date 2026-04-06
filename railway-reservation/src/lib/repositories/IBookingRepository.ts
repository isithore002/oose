/**
 * OOSE Concept: Repository Pattern (Abstraction + Interface Segregation)
 * 
 * IBookingRepository defines the data access contract for bookings.
 */

import { Booking, BookingStatus } from '../models'

export interface IBookingRepository {
  findById(id: string): Promise<Booking | null>
  findByUserId(userId: string): Promise<Booking[]>
  findByPnr(pnr: string): Promise<Booking | null>
  findAll(): Promise<Booking[]>
  create(data: {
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
  }): Promise<Booking>
  updateStatus(bookingId: string, status: BookingStatus): Promise<void>
  getBookingsWithTrainDetails(userId: string): Promise<Booking[]>
}
