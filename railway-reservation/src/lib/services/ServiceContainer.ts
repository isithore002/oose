/**
 * OOSE Concept: Dependency Injection Container + Composition Root
 * 
 * The ServiceContainer wires together all the layers of the application:
 * - Creates repositories (data access layer)
 * - Creates services (business logic layer)
 * - Sets up event bus and observers (cross-cutting concerns)
 * 
 * This is the "Composition Root" pattern — the single place where
 * all dependencies are configured and injected.
 * 
 * Benefits:
 * - All wiring is in one place (easy to understand)
 * - Each API route gets a fully-configured service instance
 * - Easy to swap implementations (e.g., for testing)
 */

import { SupabaseClient } from '@supabase/supabase-js'
import { SupabaseTrainRepository } from '../repositories/SupabaseTrainRepository'
import { SupabaseBookingRepository } from '../repositories/SupabaseBookingRepository'
import { BookingService } from './BookingService'
import { EventBus, NotificationObserver, LoggingObserver } from '../events'

export class ServiceContainer {
  private supabase: SupabaseClient
  private _bookingService?: BookingService
  private _eventBus: EventBus

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase
    this._eventBus = EventBus.getInstance()

    // Register observers (Observer Pattern setup)
    this.setupObservers()
  }

  private setupObservers(): void {
    const notifObserver = new NotificationObserver()
    notifObserver.register(this._eventBus)

    const logObserver = new LoggingObserver()
    logObserver.register(this._eventBus)
  }

  /**
   * Lazy initialization of BookingService (Lazy Singleton).
   * Creates repositories and injects them into the service.
   */
  get bookingService(): BookingService {
    if (!this._bookingService) {
      const trainRepo = new SupabaseTrainRepository(this.supabase)
      const bookingRepo = new SupabaseBookingRepository(this.supabase)
      this._bookingService = new BookingService(bookingRepo, trainRepo, this._eventBus)
    }
    return this._bookingService
  }

  /**
   * Direct access to repositories (for admin/manager use cases).
   */
  get trainRepository(): SupabaseTrainRepository {
    return new SupabaseTrainRepository(this.supabase)
  }

  get bookingRepository(): SupabaseBookingRepository {
    return new SupabaseBookingRepository(this.supabase)
  }

  get eventBus(): EventBus {
    return this._eventBus
  }
}

/**
 * Helper: Create a ServiceContainer from an authenticated Supabase client.
 * Used in API routes for quick setup.
 */
export function createServiceContainer(supabase: SupabaseClient): ServiceContainer {
  return new ServiceContainer(supabase)
}
