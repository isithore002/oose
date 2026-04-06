/**
 * OOSE Concept: Repository Pattern — Concrete Implementation
 * 
 * SupabaseTrainRepository is the concrete implementation of
 * ITrainRepository that uses Supabase as the data store.
 * 
 * This class:
 * - Implements the ITrainRepository contract
 * - Converts raw DB rows into Train domain objects (Data Mapper pattern)
 * - Encapsulates all Supabase-specific query logic
 * 
 * If we ever need to switch to a different database, we only need
 * to create a new implementation (e.g., PostgresTrainRepository)
 * without changing any service or business logic code.
 */

import { ITrainRepository } from './ITrainRepository'
import { Train } from '../models'
import { SupabaseClient } from '@supabase/supabase-js'

export class SupabaseTrainRepository implements ITrainRepository {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Data Mapper: Converts raw DB row to Train domain object.
   */
  private mapToTrain(row: any): Train {
    return new Train({
      id: row.id,
      train_number: row.train_number,
      name: row.name,
      source: row.source,
      destination: row.destination,
      departure_time: row.departure_time,
      arrival_time: row.arrival_time,
      total_seats: row.total_seats,
      available_seats: row.available_seats,
      fare_per_seat: row.fare_per_seat,
    })
  }

  async findAll(): Promise<Train[]> {
    const { data, error } = await this.supabase
      .from('trains')
      .select('*')
      .order('name', { ascending: true })

    if (error) throw new Error(`TrainRepository.findAll failed: ${error.message}`)
    return (data ?? []).map(row => this.mapToTrain(row))
  }

  async findById(id: string): Promise<Train | null> {
    const { data, error } = await this.supabase
      .from('trains')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) return null
    return this.mapToTrain(data)
  }

  async search(source: string, destination: string): Promise<Train[]> {
    const { data, error } = await this.supabase
      .from('trains')
      .select('id, train_number, name, source, destination, departure_time, arrival_time, available_seats, fare_per_seat')
      .ilike('source', source)
      .ilike('destination', destination)
      .order('departure_time', { ascending: true })

    if (error) throw new Error(`TrainRepository.search failed: ${error.message}`)
    return (data ?? []).map(row => this.mapToTrain(row))
  }

  async create(trainData: Omit<ReturnType<Train['toJSON']>, 'id' | 'duration' | 'route' | 'occupancy_percentage'>): Promise<Train> {
    const { data, error } = await this.supabase
      .from('trains')
      .insert(trainData)
      .select()
      .single()

    if (error) throw new Error(`TrainRepository.create failed: ${error.message}`)
    return this.mapToTrain(data)
  }

  async decrementSeats(trainId: string): Promise<void> {
    const { error } = await this.supabase.rpc('decrement_seats', { train_id: trainId })
    if (error) {
      console.error('Error decrementing seats:', error)
    }
  }

  async incrementSeats(trainId: string): Promise<void> {
    const { error } = await this.supabase.rpc('increment_seats', { train_id: trainId })
    if (error) {
      console.error('Error incrementing seats:', error)
    }
  }
}
