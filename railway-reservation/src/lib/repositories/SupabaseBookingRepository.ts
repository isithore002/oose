/**
 * OOSE Concept: Repository Pattern — Concrete Implementation
 * 
 * SupabaseBookingRepository implements IBookingRepository using Supabase.
 * Follows the same Data Mapper approach as SupabaseTrainRepository.
 */

import { IBookingRepository } from './IBookingRepository'
import { Booking, BookingStatus } from '../models'
import { SupabaseClient } from '@supabase/supabase-js'

export class SupabaseBookingRepository implements IBookingRepository {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Data Mapper: Convert raw DB row → Booking domain object.
   */
  private mapToBooking(row: any): Booking {
    return new Booking({
      id: row.id,
      pnr: row.pnr,
      user_id: row.user_id,
      train_id: row.train_id,
      status: row.status,
      journey_date: row.journey_date,
      total_fare: row.total_fare,
      passenger_name: row.passenger_name,
      passenger_age: row.passenger_age,
      passenger_gender: row.passenger_gender,
      seat_number: row.seat_number,
      created_at: row.created_at,
      trains: row.trains,
    })
  }

  async findById(id: string): Promise<Booking | null> {
    const { data, error } = await this.supabase
      .from('bookings')
      .select('*, trains(name, train_number, source, destination, departure_time, arrival_time)')
      .eq('id', id)
      .single()

    if (error || !data) return null
    return this.mapToBooking(data)
  }

  async findByUserId(userId: string): Promise<Booking[]> {
    const { data, error } = await this.supabase
      .from('bookings')
      .select(`
        id, pnr, status, journey_date, total_fare,
        passenger_name, passenger_age, seat_number, train_id,
        user_id, created_at,
        trains (
          name, train_number,
          source, destination,
          departure_time, arrival_time
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(`BookingRepository.findByUserId failed: ${error.message}`)
    return (data ?? []).map(row => this.mapToBooking(row))
  }

  async findByPnr(pnr: string): Promise<Booking | null> {
    const { data, error } = await this.supabase
      .from('bookings')
      .select('*, trains(name, train_number, source, destination, departure_time, arrival_time)')
      .eq('pnr', pnr)
      .single()

    if (error || !data) return null
    return this.mapToBooking(data)
  }

  async findAll(): Promise<Booking[]> {
    const { data, error } = await this.supabase
      .from('bookings')
      .select(`
        id, pnr, status, journey_date, total_fare,
        passenger_name, seat_number, train_id, user_id,
        created_at,
        trains (
          name, train_number,
          source, destination,
          departure_time, arrival_time
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw new Error(`BookingRepository.findAll failed: ${error.message}`)
    return (data ?? []).map(row => this.mapToBooking(row))
  }

  async create(bookingData: {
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
    let { data, error } = await this.supabase
      .from('bookings')
      .insert(bookingData)
      .select()
      .single()

    if (error) {
      // Fallback without seat_number if column doesn't exist yet
      if (error.code === 'PGRST204' || error.message.includes('column "seat_number"')) {
        console.warn("Please run 'ALTER TABLE bookings ADD COLUMN seat_number TEXT;' in Supabase!")
        const { seat_number, ...dataWithoutSeat } = bookingData
        const fallback = await this.supabase
          .from('bookings')
          .insert(dataWithoutSeat)
          .select()
          .single()

        if (fallback.error) throw new Error(`BookingRepository.create failed: ${fallback.error.message}`)
        data = fallback.data
      } else {
        throw new Error(`BookingRepository.create failed: ${error.message}`)
      }
    }

    return this.mapToBooking(data)
  }

  async updateStatus(bookingId: string, status: BookingStatus): Promise<void> {
    const { error } = await this.supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId)

    if (error) throw new Error(`BookingRepository.updateStatus failed: ${error.message}`)
  }

  async getBookingsWithTrainDetails(userId: string): Promise<Booking[]> {
    return this.findByUserId(userId)
  }
}
