/**
 * OOSE Concept: Entity / Domain Model
 * 
 * Payment domain model for financial transactions.
 */
export type PaymentStatus = 'success' | 'failed' | 'refunded' | 'pending'
export type PaymentMethod = 'razorpay' | 'online' | 'cash'

export class Payment {
  private _id: string
  private _bookingId: string
  private _amount: number
  private _method: PaymentMethod
  private _status: PaymentStatus
  private _transactionId: string
  private _createdAt: string

  constructor(data: {
    id?: string
    booking_id: string
    amount: number
    method: PaymentMethod
    status: PaymentStatus
    transaction_id: string
    created_at?: string
  }) {
    this._id = data.id ?? ''
    this._bookingId = data.booking_id
    this._amount = data.amount
    this._method = data.method
    this._status = data.status
    this._transactionId = data.transaction_id
    this._createdAt = data.created_at ?? new Date().toISOString()
  }

  get id(): string { return this._id }
  get bookingId(): string { return this._bookingId }
  get amount(): number { return this._amount }
  get method(): PaymentMethod { return this._method }
  get status(): PaymentStatus { return this._status }
  get transactionId(): string { return this._transactionId }
  get createdAt(): string { return this._createdAt }

  get isSuccessful(): boolean { return this._status === 'success' }
  get isRefunded(): boolean { return this._status === 'refunded' }

  toJSON() {
    return {
      id: this._id,
      booking_id: this._bookingId,
      amount: this._amount,
      method: this._method,
      status: this._status,
      transaction_id: this._transactionId,
      created_at: this._createdAt,
    }
  }
}
