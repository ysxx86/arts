class SmartPolling {
  constructor(options = {}) {
    this.minInterval = options.minInterval || 1000
    this.maxInterval = options.maxInterval || 10000
    this.currentInterval = this.minInterval
    this.timer = null
    this.callback = null
    this.lastData = null
    this.isPolling = false
    this.errorCount = 0
    this.maxErrors = 3
  }

  start(callback) {
    if (this.isPolling) return
    
    this.callback = callback
    this.isPolling = true
    this.poll()
  }

  stop() {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
    this.isPolling = false
    this.lastData = null
    this.errorCount = 0
  }

  async poll() {
    if (!this.isPolling || !this.callback) return
    
    try {
      const data = await this.callback()
      
      // 检查数据是否变化
      const dataChanged = JSON.stringify(data) !== JSON.stringify(this.lastData)
      
      if (dataChanged) {
        // 数据变化时，加快轮询
        this.currentInterval = this.minInterval
        this.lastData = data
        this.errorCount = 0
      } else {
        // 数据无变化时，逐渐减慢轮询
        this.currentInterval = Math.min(
          this.currentInterval * 1.5,
          this.maxInterval
        )
      }
      
    } catch (err) {
      console.error('轮询失败:', err)
      this.errorCount++
      
      // 错误时减慢轮询
      this.currentInterval = Math.min(
        this.currentInterval * 2,
        this.maxInterval
      )
      
      // 连续错误超过阈值时停止轮询
      if (this.errorCount >= this.maxErrors) {
        console.error('连续错误次数过多，停止轮询')
        this.stop()
        return
      }
    }
    
    // 继续下一次轮询
    if (this.isPolling) {
      this.timer = setTimeout(() => this.poll(), this.currentInterval)
    }
  }

  reset() {
    this.currentInterval = this.minInterval
    this.errorCount = 0
    this.lastData = null
  }
}

export default SmartPolling
