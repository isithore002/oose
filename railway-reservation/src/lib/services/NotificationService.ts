/**
 * OOSE Concept: Strategy Pattern (for Notifications)
 * 
 * The Strategy Pattern defines a family of algorithms (notification
 * methods), encapsulates each one, and makes them interchangeable.
 * 
 * INotificationStrategy is the abstract strategy interface.
 * EmailNotificationStrategy and SMSNotificationStrategy are concrete strategies.
 * NotificationService is the context that uses strategies.
 * 
 * Benefits:
 * - Open/Closed Principle: New notification channels (push, Slack, etc.)
 *   can be added without modifying existing code
 * - Single Responsibility: Each strategy handles one notification method
 * - Testability: Strategies can be tested independently
 */

import { Booking, Train } from '../models'

// --- Strategy Interface ---
export interface INotificationStrategy {
  readonly channelName: string
  send(data: NotificationData): Promise<boolean>
}

export type NotificationData = {
  passengerName: string
  email: string
  phone?: string
  pnr: string
  trainName: string
  source: string
  destination: string
  journeyDate: string
  departureTime: string
  seatNumber: string
  fare: number
}

// --- Concrete Strategy: Email ---
export class EmailNotificationStrategy implements INotificationStrategy {
  readonly channelName = 'email'

  async send(data: NotificationData): Promise<boolean> {
    if (!process.env.RESEND_API_KEY) return false

    try {
      const { Resend } = await import('resend')
      const resend = new Resend(process.env.RESEND_API_KEY)

      const { error } = await resend.emails.send({
        from: 'Van Lang Tour <tickets@vanlangour.com>',
        to: data.email,
        subject: `Booking confirmed — PNR ${data.pnr}`,
        html: this.buildEmailTemplate(data),
      })

      if (error) console.error('Email send failed:', error)
      return !error
    } catch (err) {
      console.error('Email strategy error:', err)
      return false
    }
  }

  private buildEmailTemplate(data: NotificationData): string {
    return `
      <!DOCTYPE html>
      <html>
      <body style="background:#111;color:#fff;font-family:sans-serif;padding:32px;margin:0">
        <div style="max-width:480px;margin:0 auto">
          <h1 style="color:#ccaa66;font-size:22px;margin-bottom:4px">Van Lang Tour</h1>
          <p style="color:#666;font-size:13px;margin-top:0">Your ticket is confirmed</p>
          <div style="background:#1a1a1a;border:1px solid #2a2a2a;border-radius:12px;padding:24px;margin:24px 0">
            <p style="color:#888;font-size:11px;margin:0 0 4px">PNR NUMBER</p>
            <p style="color:#ccaa66;font-size:22px;font-weight:bold;letter-spacing:3px;margin:0 0 20px">${data.pnr}</p>
            <table style="width:100%;font-size:13px;border-collapse:collapse">
              <tr><td style="color:#666;padding:6px 0">Passenger</td><td style="color:#fff;text-align:right">${data.passengerName}</td></tr>
              <tr><td style="color:#666;padding:6px 0">Train</td><td style="color:#fff;text-align:right">${data.trainName}</td></tr>
              <tr><td style="color:#666;padding:6px 0">Route</td><td style="color:#fff;text-align:right">${data.source} → ${data.destination}</td></tr>
              <tr><td style="color:#666;padding:6px 0">Date</td><td style="color:#fff;text-align:right">${data.journeyDate}</td></tr>
              <tr><td style="color:#666;padding:6px 0">Departure</td><td style="color:#fff;text-align:right">${data.departureTime}</td></tr>
              <tr><td style="color:#666;padding:6px 0">Seat</td><td style="color:#fff;text-align:right">${data.seatNumber || 'General'}</td></tr>
              <tr style="border-top:1px solid #2a2a2a">
                <td style="color:#666;padding:10px 0 0">Fare paid</td>
                <td style="color:#ccaa66;font-weight:bold;text-align:right;padding-top:10px">₹${data.fare.toLocaleString('en-IN')}</td>
              </tr>
            </table>
          </div>
          <p style="color:#444;font-size:11px;text-align:center">
            Carry a valid photo ID during your journey.<br/>
            Van Lang Tour Railway Reservation System
          </p>
        </div>
      </body>
      </html>
    `
  }
}

// --- Concrete Strategy: SMS ---
export class SMSNotificationStrategy implements INotificationStrategy {
  readonly channelName = 'sms'

  async send(data: NotificationData): Promise<boolean> {
    if (!data.phone || !process.env.TWILIO_ACCOUNT_SID) return false

    try {
      const twilio = require('twilio')(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      )

      await twilio.messages.create({
        body: `VLT Booking Confirmed! PNR: ${data.pnr} | ${data.source}→${data.destination} | ${data.journeyDate} ${data.departureTime} | Seat: ${data.seatNumber || 'General'} | Fare: INR ${data.fare}`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: data.phone,
      })
      return true
    } catch (err) {
      console.error('SMS strategy error:', err)
      return false
    }
  }
}

/**
 * OOSE Concept: Context (Strategy Pattern)
 * 
 * NotificationService holds a collection of strategies and
 * executes them all when a notification needs to be sent.
 * 
 * New strategies can be added at runtime without modifying
 * this class (Open/Closed Principle).
 */
export class NotificationService {
  private strategies: INotificationStrategy[] = []

  /**
   * Register a notification strategy (Open/Closed Principle).
   */
  addStrategy(strategy: INotificationStrategy): void {
    this.strategies.push(strategy)
  }

  /**
   * Remove a strategy by channel name.
   */
  removeStrategy(channelName: string): void {
    this.strategies = this.strategies.filter(s => s.channelName !== channelName)
  }

  /**
   * Send notification via all registered strategies.
   * Each strategy is independent — failure in one does not affect others.
   */
  async notifyAll(data: NotificationData): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {}

    await Promise.all(
      this.strategies.map(async (strategy) => {
        try {
          results[strategy.channelName] = await strategy.send(data)
        } catch {
          results[strategy.channelName] = false
        }
      })
    )

    return results
  }

  /**
   * Convenience: Build NotificationData from domain objects.
   */
  static buildNotificationData(
    booking: Booking,
    trainData: { name: string; source: string; destination: string; departure_time: string },
    userData: { email: string; phone?: string }
  ): NotificationData {
    return {
      passengerName: booking.passengerName,
      email: userData.email,
      phone: userData.phone,
      pnr: booking.pnr,
      trainName: trainData.name,
      source: trainData.source,
      destination: trainData.destination,
      journeyDate: booking.journeyDate,
      departureTime: trainData.departure_time,
      seatNumber: booking.seatNumber || 'General',
      fare: booking.totalFare,
    }
  }
}
