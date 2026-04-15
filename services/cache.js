class CacheManager {
  constructor() {
    this.cache = new Map()
    this.defaultTTL = 30000
  }

  set(key, value, ttl = this.defaultTTL) {
    const expireTime = Date.now() + ttl
    this.cache.set(key, { value, expireTime })
  }

  get(key) {
    const item = this.cache.get(key)
    if (!item) return null
    
    if (Date.now() > item.expireTime) {
      this.cache.delete(key)
      return null
    }
    
    return item.value
  }

  has(key) {
    return this.get(key) !== null
  }

  delete(key) {
    this.cache.delete(key)
  }

  clear() {
    this.cache.clear()
  }

  getOrSet(key, fetcher, ttl = this.defaultTTL) {
    const cached = this.get(key)
    if (cached !== null) {
      return cached
    }
    
    const value = fetcher()
    this.set(key, value, ttl)
    return value
  }

  async getOrSetAsync(key, fetcher, ttl = this.defaultTTL) {
    const cached = this.get(key)
    if (cached !== null) {
      return cached
    }
    
    const value = await fetcher()
    this.set(key, value, ttl)
    return value
  }
}

export default new CacheManager()
