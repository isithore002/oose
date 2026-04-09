/**
 * Retry Logic for Failed Notifications
 *
 * OOSE Concepts:
 * - Decorator Pattern: Wraps strategies with retry logic
 * - Strategy Pattern: Applies to any notification strategy
 * - Resilience Pattern: Exponential backoff with jitter
 *
 * Retry Strategy:
 * - Maximum 3 attempts
 * - Exponential backoff: 1s, 2s, 4s
 * - Jitter to prevent thundering herd
 * - Circuit breaker for failing services
 */

import type { INotificationStrategy, NotificationData } from './NotificationService'

export interface RetryConfig {
  maxAttempts: number
  baseDelay: number // milliseconds
  maxDelay: number // milliseconds
  exponentialBase: number
  jitter: boolean
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  exponentialBase: 2,
  jitter: true,
}

/**
 * Retry Statistics for monitoring
 */
export interface RetryStats {
  channelName: string
  totalAttempts: number
  successfulAttempts: number
  failedAttempts: number
  lastAttemptTime: string
  consecutiveFailures: number
}

/**
 * Decorator Pattern: Wraps any notification strategy with retry logic
 */
export class RetryableNotificationStrategy implements INotificationStrategy {
  private stats: RetryStats
  private circuitBreakerThreshold = 5 // Open circuit after 5 consecutive failures
  private isCircuitOpen = false

  constructor(
    private readonly baseStrategy: INotificationStrategy,
    private readonly config: RetryConfig = DEFAULT_RETRY_CONFIG
  ) {
    this.stats = {
      channelName: baseStrategy.channelName,
      totalAttempts: 0,
      successfulAttempts: 0,
      failedAttempts: 0,
      lastAttemptTime: new Date().toISOString(),
      consecutiveFailures: 0,
    }
  }

  get channelName(): string {
    return this.baseStrategy.channelName
  }

  /**
   * Send notification with retry logic
   */
  async send(data: NotificationData): Promise<boolean> {
    // Circuit breaker: If too many failures, don't even try
    if (this.isCircuitOpen) {
      console.warn(
        `Circuit breaker OPEN for ${this.channelName}. Skipping notification.`
      )
      return false
    }

    let lastError: Error | null = null

    for (let attempt = 1; attempt <= this.config.maxAttempts; attempt++) {
      try {
        this.stats.totalAttempts++
        this.stats.lastAttemptTime = new Date().toISOString()

        // Attempt to send
        const success = await this.baseStrategy.send(data)

        if (success) {
          this.stats.successfulAttempts++
          this.stats.consecutiveFailures = 0
          this.maybeCloseCircuit()

          if (attempt > 1) {
            console.log(
              `✅ ${this.channelName} notification succeeded on attempt ${attempt}/${this.config.maxAttempts}`
            )
          }

          return true
        } else {
          throw new Error(`Strategy returned false`)
        }
      } catch (error) {
        lastError = error as Error
        this.stats.failedAttempts++
        this.stats.consecutiveFailures++

        console.warn(
          `⚠️ ${this.channelName} notification failed on attempt ${attempt}/${this.config.maxAttempts}:`,
          lastError.message
        )

        // Check if we should open the circuit breaker
        if (this.stats.consecutiveFailures >= this.circuitBreakerThreshold) {
          this.openCircuit()
        }

        // If this was the last attempt, give up
        if (attempt >= this.config.maxAttempts) {
          console.error(
            `❌ ${this.channelName} notification failed after ${this.config.maxAttempts} attempts`
          )
          return false
        }

        // Calculate delay for next attempt (exponential backoff with jitter)
        const delay = this.calculateDelay(attempt)
        console.log(`⏳ Retrying ${this.channelName} in ${delay}ms...`)

        await this.sleep(delay)
      }
    }

    return false
  }

  /**
   * Calculate delay with exponential backoff and optional jitter
   */
  private calculateDelay(attempt: number): number {
    // Exponential backoff: baseDelay * (exponentialBase ^ (attempt - 1))
    const exponentialDelay =
      this.config.baseDelay * Math.pow(this.config.exponentialBase, attempt - 1)

    // Cap at maxDelay
    let delay = Math.min(exponentialDelay, this.config.maxDelay)

    // Add jitter (randomness) to prevent thundering herd problem
    if (this.config.jitter) {
      const jitterAmount = delay * 0.3 // +/- 30% jitter
      const jitter = Math.random() * jitterAmount * 2 - jitterAmount
      delay = Math.max(0, delay + jitter)
    }

    return Math.floor(delay)
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Open circuit breaker
   */
  private openCircuit() {
    this.isCircuitOpen = true
    console.error(
      `🚨 Circuit breaker OPENED for ${this.channelName} after ${this.stats.consecutiveFailures} consecutive failures`
    )

    // Auto-reset circuit after 60 seconds
    setTimeout(() => {
      this.closeCircuit()
    }, 60000)
  }

  /**
   * Close circuit breaker
   */
  private closeCircuit() {
    this.isCircuitOpen = false
    console.log(`🔄 Circuit breaker CLOSED for ${this.channelName}`)
  }

  /**
   * Maybe close circuit if failures are reducing
   */
  private maybeCloseCircuit() {
    if (this.isCircuitOpen && this.stats.consecutiveFailures === 0) {
      this.closeCircuit()
    }
  }

  /**
   * Get retry statistics
   */
  getStats(): RetryStats {
    return { ...this.stats }
  }

  /**
   * Reset statistics (for testing or monitoring)
   */
  resetStats() {
    this.stats = {
      channelName: this.baseStrategy.channelName,
      totalAttempts: 0,
      successfulAttempts: 0,
      failedAttempts: 0,
      lastAttemptTime: new Date().toISOString(),
      consecutiveFailures: 0,
    }
    this.isCircuitOpen = false
  }
}

/**
 * Enhanced Notification Service with Retry Logic
 */
export class ResilientNotificationService {
  private strategies: RetryableNotificationStrategy[] = []

  /**
   * Add a strategy with automatic retry wrapping
   */
  addStrategy(
    strategy: INotificationStrategy,
    retryConfig?: Partial<RetryConfig>
  ): void {
    const config = { ...DEFAULT_RETRY_CONFIG, ...retryConfig }
    const retryableStrategy = new RetryableNotificationStrategy(strategy, config)
    this.strategies.push(retryableStrategy)
  }

  /**
   * Remove a strategy by channel name
   */
  removeStrategy(channelName: string): void {
    this.strategies = this.strategies.filter(
      (s) => s.channelName !== channelName
    )
  }

  /**
   * Send notification via all strategies with retries
   */
  async notifyAll(
    data: NotificationData
  ): Promise<Record<string, { success: boolean; stats: RetryStats }>> {
    const results: Record<string, { success: boolean; stats: RetryStats }> = {}

    await Promise.all(
      this.strategies.map(async (strategy) => {
        try {
          const success = await strategy.send(data)
          results[strategy.channelName] = {
            success,
            stats: strategy.getStats(),
          }
        } catch (error) {
          results[strategy.channelName] = {
            success: false,
            stats: strategy.getStats(),
          }
        }
      })
    )

    return results
  }

  /**
   * Get all retry statistics
   */
  getAllStats(): RetryStats[] {
    return this.strategies.map((s) => s.getStats())
  }

  /**
   * Reset all statistics
   */
  resetAllStats() {
    this.strategies.forEach((s) => s.resetStats())
  }
}

/**
 * USAGE EXAMPLE:
 *
 * ```ts
 * import { ResilientNotificationService } from '@/lib/services/RetryableNotificationService'
 * import { EmailNotificationStrategy, SMSNotificationStrategy } from '@/lib/services/NotificationService'
 *
 * const notificationService = new ResilientNotificationService()
 *
 * // Add strategies with custom retry config
 * notificationService.addStrategy(new EmailNotificationStrategy(), {
 *   maxAttempts: 3,
 *   baseDelay: 1000,
 *   jitter: true
 * })
 *
 * notificationService.addStrategy(new SMSNotificationStrategy(), {
 *   maxAttempts: 2,
 *   baseDelay: 2000,
 *   jitter: true
 * })
 *
 * // Send notifications with automatic retries
 * const results = await notificationService.notifyAll(notificationData)
 *
 * console.log('Email success:', results.email.success)
 * console.log('Email stats:', results.email.stats)
 * console.log('SMS success:', results.sms.success)
 * console.log('SMS stats:', results.sms.stats)
 *
 * // Monitor retry statistics
 * const allStats = notificationService.getAllStats()
 * console.log('All notification stats:', allStats)
 * ```
 */

/**
 * Factory function to create resilient notification service
 */
export function createResilientNotificationService(): ResilientNotificationService {
  return new ResilientNotificationService()
}
