/**
 * OOSE Concept: Barrel Export (Module Organization)
 * 
 * Central export point for all domain models.
 * Follows the principle of High Cohesion — all domain entities
 * are grouped together in the models module.
 */

export { Train } from './Train'
export { Booking, type BookingStatus } from './Booking'
export { User, type UserRole } from './User'
export { Payment, type PaymentStatus, type PaymentMethod } from './Payment'
