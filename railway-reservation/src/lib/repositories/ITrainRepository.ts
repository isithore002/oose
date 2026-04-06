/**
 * OOSE Concept: Repository Pattern (Abstraction + Interface Segregation)
 * 
 * ITrainRepository defines a contract for train data access.
 * This abstracts away the database implementation details
 * (Supabase, PostgreSQL, etc.) from the business logic.
 * 
 * Benefits:
 * - Testability: Easy to mock in unit tests
 * - Flexibility: Can swap database providers without changing services
 * - Separation of Concerns: Data access is isolated from business logic
 */

import { Train } from '../models'

export interface ITrainRepository {
  findAll(): Promise<Train[]>
  findById(id: string): Promise<Train | null>
  search(source: string, destination: string): Promise<Train[]>
  create(data: Omit<ReturnType<Train['toJSON']>, 'id' | 'duration' | 'route' | 'occupancy_percentage'>): Promise<Train>
  decrementSeats(trainId: string): Promise<void>
  incrementSeats(trainId: string): Promise<void>
}
