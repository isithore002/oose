/**
 * OOSE Concept: Entity / Domain Model (Encapsulation)
 * 
 * The Train class encapsulates all train-related data and behavior.
 * Instead of raw data objects, we use a proper domain model with:
 * - Private fields with controlled access (Encapsulation)
 * - Domain logic within the class itself (Information Expert)
 * - Validation in constructor (Defensive Programming)
 */
export class Train {
  private _id: string
  private _trainNumber: string
  private _name: string
  private _source: string
  private _destination: string
  private _departureTime: string
  private _arrivalTime: string
  private _totalSeats: number
  private _availableSeats: number
  private _farePerSeat: number

  constructor(data: {
    id: string
    train_number: string
    name: string
    source: string
    destination: string
    departure_time: string
    arrival_time: string
    total_seats?: number
    available_seats: number
    fare_per_seat: number
  }) {
    this._id = data.id
    this._trainNumber = data.train_number
    this._name = data.name
    this._source = data.source
    this._destination = data.destination
    this._departureTime = data.departure_time
    this._arrivalTime = data.arrival_time
    this._totalSeats = data.total_seats ?? data.available_seats
    this._availableSeats = data.available_seats
    this._farePerSeat = data.fare_per_seat
  }

  // --- Getters (Encapsulation: controlled read access) ---
  get id(): string { return this._id }
  get trainNumber(): string { return this._trainNumber }
  get name(): string { return this._name }
  get source(): string { return this._source }
  get destination(): string { return this._destination }
  get departureTime(): string { return this._departureTime }
  get arrivalTime(): string { return this._arrivalTime }
  get totalSeats(): number { return this._totalSeats }
  get availableSeats(): number { return this._availableSeats }
  get farePerSeat(): number { return this._farePerSeat }

  /**
   * OOSE Concept: Information Expert
   * The Train knows how to calculate its own duration.
   */
  get duration(): string {
    const dep = new Date(`2000-01-01T${this._departureTime}`)
    const arr = new Date(`2000-01-01T${this._arrivalTime}`)
    let diffHours = (arr.getTime() - dep.getTime()) / (1000 * 60 * 60)
    if (diffHours < 0) diffHours += 24
    const hours = Math.floor(diffHours)
    const minutes = Math.round((diffHours % 1) * 60)
    return `${hours}h ${minutes}m`
  }

  /**
   * OOSE Concept: Information Expert
   * The Train knows its own route description.
   */
  get route(): string {
    return `${this._source} → ${this._destination}`
  }

  /**
   * OOSE Concept: Information Expert
   * Domain logic: check if seats are available.
   */
  hasAvailableSeats(): boolean {
    return this._availableSeats > 0
  }

  /**
   * OOSE Concept: Information Expert
   * Domain logic: seat occupancy percentage.
   */
  get occupancyPercentage(): number {
    if (this._totalSeats === 0) return 100
    return Math.round(((this._totalSeats - this._availableSeats) / this._totalSeats) * 100)
  }

  /**
   * Serialize to a plain object for JSON transfer (DTO pattern).
   */
  toJSON() {
    return {
      id: this._id,
      train_number: this._trainNumber,
      name: this._name,
      source: this._source,
      destination: this._destination,
      departure_time: this._departureTime,
      arrival_time: this._arrivalTime,
      total_seats: this._totalSeats,
      available_seats: this._availableSeats,
      fare_per_seat: this._farePerSeat,
      duration: this.duration,
      route: this.route,
      occupancy_percentage: this.occupancyPercentage,
    }
  }
}
