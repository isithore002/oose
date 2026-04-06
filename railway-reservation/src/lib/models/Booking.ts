/**
 * OOSE Concept: Entity / Domain Model (Encapsulation)
 * 
 * Booking represents a reservation with:
 * - State management via State Pattern (status transitions)
 * - Encapsulated business rules (cancellation policy, refund eligibility)
 * - Information Expert: booking knows its own status transitions
 */

export type BookingStatus = 'confirmed' | 'cancelled' | 'waiting' | 'pending'

export class Booking {
  private _id: string
  private _pnr: string
  private _userId: string
  private _trainId: string
  private _status: BookingStatus
  private _journeyDate: string
  private _totalFare: number
  private _passengerName: string
  private _passengerAge: number
  private _passengerGender: string
  private _seatNumber: string | null
  private _createdAt: string
  private _train?: {
    name: string
    train_number: string
    source: string
    destination: string
    departure_time: string
    arrival_time: string
  }

  constructor(data: {
    id: string
    pnr: string
    user_id: string
    train_id: string
    status: BookingStatus
    journey_date: string
    total_fare: number
    passenger_name: string
    passenger_age?: number
    passenger_gender?: string
    seat_number?: string | null
    created_at: string
    trains?: {
      name: string
      train_number: string
      source: string
      destination: string
      departure_time: string
      arrival_time: string
    }
  }) {
    this._id = data.id
    this._pnr = data.pnr
    this._userId = data.user_id
    this._trainId = data.train_id
    this._status = data.status
    this._journeyDate = data.journey_date
    this._totalFare = data.total_fare
    this._passengerName = data.passenger_name
    this._passengerAge = data.passenger_age ?? 0
    this._passengerGender = data.passenger_gender ?? 'Other'
    this._seatNumber = data.seat_number ?? null
    this._createdAt = data.created_at
    this._train = data.trains
  }

  // --- Getters (Encapsulation) ---
  get id(): string { return this._id }
  get pnr(): string { return this._pnr }
  get userId(): string { return this._userId }
  get trainId(): string { return this._trainId }
  get status(): BookingStatus { return this._status }
  get journeyDate(): string { return this._journeyDate }
  get totalFare(): number { return this._totalFare }
  get passengerName(): string { return this._passengerName }
  get passengerAge(): number { return this._passengerAge }
  get passengerGender(): string { return this._passengerGender }
  get seatNumber(): string | null { return this._seatNumber }
  get createdAt(): string { return this._createdAt }
  get train() { return this._train }

  /**
   * OOSE Concept: State Pattern (simplified)
   * Valid status transitions are enforced within the domain model.
   */
  private static VALID_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
    pending:   ['confirmed', 'cancelled', 'waiting'],
    waiting:   ['confirmed', 'cancelled'],
    confirmed: ['cancelled'],
    cancelled: [],  // terminal state
  }

  /**
   * OOSE Concept: Information Expert
   * The Booking knows whether a particular state transition is valid.
   */
  canTransitionTo(newStatus: BookingStatus): boolean {
    return Booking.VALID_TRANSITIONS[this._status]?.includes(newStatus) ?? false
  }

  /**
   * Mutate status with validation (controlled mutation).
   */
  transitionTo(newStatus: BookingStatus): void {
    if (!this.canTransitionTo(newStatus)) {
      throw new Error(
        `Invalid status transition: ${this._status} → ${newStatus}`
      )
    }
    this._status = newStatus
  }

  /**
   * OOSE Concept: Information Expert
   * The Booking knows whether it is eligible for cancellation.
   */
  get isCancellable(): boolean {
    return this._status === 'confirmed' && !this.isJourneyPast
  }

  /**
   * Domain logic: check if the journey date is in the past.
   */
  get isJourneyPast(): boolean {
    return new Date(this._journeyDate) < new Date()
  }

  /**
   * OOSE Concept: Information Expert
   * The Booking can calculate its own refund amount based on policy.
   */
  calculateRefund(): number {
    if (!this.isCancellable) return 0

    const hoursUntilJourney =
      (new Date(this._journeyDate).getTime() - Date.now()) / (1000 * 60 * 60)

    // Refund policy (business rule encapsulated in domain model):
    //  > 48 hours: 100% refund
    //  24-48 hours: 75% refund
    //  < 24 hours: 50% refund
    if (hoursUntilJourney > 48) return this._totalFare
    if (hoursUntilJourney > 24) return Math.round(this._totalFare * 0.75)
    return Math.round(this._totalFare * 0.5)
  }

  /**
   * Generate a unique PNR. (Factory Method pattern within the domain)
   */
  static generatePNR(): string {
    return 'PNR' + Math.random().toString(36).substring(2, 10).toUpperCase()
  }

  /**
   * Serialize to a plain JSON-serializable object (DTO pattern).
   */
  toJSON() {
    return {
      id: this._id,
      pnr: this._pnr,
      user_id: this._userId,
      train_id: this._trainId,
      status: this._status,
      journey_date: this._journeyDate,
      total_fare: this._totalFare,
      passenger_name: this._passengerName,
      passenger_age: this._passengerAge,
      passenger_gender: this._passengerGender,
      seat_number: this._seatNumber,
      created_at: this._createdAt,
      trains: this._train,
      is_cancellable: this.isCancellable,
      refund_amount: this.calculateRefund(),
    }
  }
}
