/**
 * OOSE Concept: Strategy Pattern + Singleton Pattern
 *
 * CacheService provides an abstraction layer for caching operations.
 * It uses the Strategy pattern to allow different caching backends
 * (Redis, in-memory, etc.) and Singleton pattern for single instance.
 *
 * Benefits:
 * - Performance: Reduces database queries
 * - Scalability: Cache can be distributed across multiple servers
 * - Flexibility: Easy to swap caching strategies
 * - Testability: Can use in-memory cache for tests
 */

import Redis from 'ioredis'

export interface ICacheStrategy {
  get(key: string): Promise<string | null>
  set(key: string, value: string, ttl?: number): Promise<void>
  del(key: string): Promise<void>
  clear(pattern?: string): Promise<void>
}

/**
 * Redis caching strategy implementation
 */
export class RedisCacheStrategy implements ICacheStrategy {
  private client: Redis

  constructor() {
    // Initialize Redis client
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'

    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000)
        return delay
      },
      enableReadyCheck: true,
      lazyConnect: true, // Connect only when needed
    })

    this.client.on('error', (err) => {
      console.error('Redis connection error:', err)
    })

    this.client.on('connect', () => {
      console.log('Redis connected successfully')
    })
  }

  async connect() {
    try {
      await this.client.connect()
    } catch (error) {
      console.error('Failed to connect to Redis:', error)
      throw error
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key)
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error)
      return null
    }
  }

  async set(key: string, value: string, ttl: number = 3600): Promise<void> {
    try {
      await this.client.setex(key, ttl, value)
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error)
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key)
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error)
    }
  }

  async clear(pattern: string = '*'): Promise<void> {
    try {
      const keys = await this.client.keys(pattern)
      if (keys.length > 0) {
        await this.client.del(...keys)
      }
    } catch (error) {
      console.error(`Cache clear error for pattern ${pattern}:`, error)
    }
  }

  async disconnect() {
    await this.client.quit()
  }
}

/**
 * In-memory caching strategy (fallback or for testing)
 */
export class InMemoryCacheStrategy implements ICacheStrategy {
  private cache: Map<string, { value: string; expires: number }> = new Map()

  async get(key: string): Promise<string | null> {
    const item = this.cache.get(key)
    if (!item) return null

    if (Date.now() > item.expires) {
      this.cache.delete(key)
      return null
    }

    return item.value
  }

  async set(key: string, value: string, ttl: number = 3600): Promise<void> {
    const expires = Date.now() + ttl * 1000
    this.cache.set(key, { value, expires })
  }

  async del(key: string): Promise<void> {
    this.cache.delete(key)
  }

  async clear(pattern?: string): Promise<void> {
    if (!pattern || pattern === '*') {
      this.cache.clear()
      return
    }

    // Simple pattern matching (only supports * wildcard)
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$')
    const keysToDelete = Array.from(this.cache.keys()).filter((key) =>
      regex.test(key)
    )
    keysToDelete.forEach((key) => this.cache.delete(key))
  }
}

/**
 * CacheService: Main caching interface using Strategy pattern
 * Singleton pattern ensures only one instance exists
 */
export class CacheService {
  private static instance: CacheService | null = null
  private strategy: ICacheStrategy
  private prefix: string = 'railway:'

  private constructor(strategy: ICacheStrategy) {
    this.strategy = strategy
  }

  /**
   * Singleton pattern: Get or create the single CacheService instance
   */
  static async getInstance(): Promise<CacheService> {
    if (!CacheService.instance) {
      // Try to use Redis, fallback to in-memory if Redis is not available
      let strategy: ICacheStrategy

      try {
        const redisStrategy = new RedisCacheStrategy()
        await redisStrategy.connect()
        strategy = redisStrategy
        console.log('Using Redis cache strategy')
      } catch (error) {
        console.warn('Redis not available, falling back to in-memory cache')
        strategy = new InMemoryCacheStrategy()
      }

      CacheService.instance = new CacheService(strategy)
    }

    return CacheService.instance
  }

  /**
   * For testing: create instance with custom strategy
   */
  static createWithStrategy(strategy: ICacheStrategy): CacheService {
    return new CacheService(strategy)
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`
  }

  /**
   * Get value from cache, return null if not found or expired
   */
  async get<T>(key: string): Promise<T | null> {
    const fullKey = this.getKey(key)
    const value = await this.strategy.get(fullKey)

    if (!value) return null

    try {
      return JSON.parse(value) as T
    } catch (error) {
      console.error(`Failed to parse cached value for key ${fullKey}:`, error)
      return null
    }
  }

  /**
   * Set value in cache with TTL (Time To Live) in seconds
   */
  async set<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
    const fullKey = this.getKey(key)
    const stringValue = JSON.stringify(value)
    await this.strategy.set(fullKey, stringValue, ttl)
  }

  /**
   * Delete value from cache
   */
  async delete(key: string): Promise<void> {
    const fullKey = this.getKey(key)
    await this.strategy.del(fullKey)
  }

  /**
   * Clear cache by pattern (e.g., 'trains:*' clears all train-related caches)
   */
  async clearPattern(pattern: string): Promise<void> {
    const fullPattern = this.getKey(pattern)
    await this.strategy.clear(fullPattern)
  }

  /**
   * Cache wrapper: Get from cache or fetch from function
   *
   * Usage:
   * const trains = await cacheService.getOrSet('trains:all', async () => {
   *   return await trainRepository.findAll()
   * }, 300) // Cache for 5 minutes
   */
  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number = 3600
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key)
    if (cached !== null) {
      return cached
    }

    // If not in cache, fetch and store
    const value = await fetchFn()
    await this.set(key, value, ttl)
    return value
  }

  /**
   * Generate cache key for train search
   */
  static getTrainSearchKey(source: string, destination: string): string {
    return `trains:search:${source}:${destination}`
  }

  /**
   * Generate cache key for train by ID
   */
  static getTrainByIdKey(id: string): string {
    return `trains:id:${id}`
  }

  /**
   * Generate cache key for seat availability
   */
  static getSeatAvailabilityKey(trainId: string, date: string): string {
    return `seats:${trainId}:${date}`
  }
}

// Export helper function to get cache service instance
export const getCacheService = CacheService.getInstance

/**
 * Usage Example:
 *
 * // In your API route or service
 * const cacheService = await getCacheService()
 *
 * // Cache train search results
 * const trains = await cacheService.getOrSet(
 *   CacheService.getTrainSearchKey(source, destination),
 *   async () => await trainRepository.search(source, destination),
 *   300 // Cache for 5 minutes
 * )
 *
 * // Invalidate cache when train is updated
 * await cacheService.clearPattern('trains:*')
 */
