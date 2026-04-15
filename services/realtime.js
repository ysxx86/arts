class RealtimeListener {
  constructor() {
    this.watchers = new Map()
    this.listeners = new Map()
  }

  /**
   * 监听通知表的变化
   * @param {string} competitionId - 比赛ID
   * @param {Function} onChange - 变化回调函数
   * @param {string} listenerId - 监听器唯一标识
   */
  async watchNotifications(competitionId, onChange, listenerId = 'default') {
    const db = uniCloud.database()

    console.log('🔌 开始监听通知:', { competitionId, listenerId })

    try {
      // 如果已有监听器，先关闭
      if (this.watchers.has(listenerId)) {
        this.close(listenerId)
      }

      // 创建监听器
      const watcher = db.collection('arts_notification')
        .where({
          competitionId,
          timestamp: db.command.gt(Date.now())
        })
        .watch({
          onChange: (snapshot) => {
            console.log('📡 收到实时通知:', snapshot)
            
            if (snapshot.type === 'init') {
              console.log('✅ 监听初始化完成')
              return
            }
            
            if (snapshot.type === 'update' && snapshot.docChanges) {
              const newDocs = snapshot.docChanges
                .filter(change => change.type === 'add')
                .map(change => change.doc)

              if (newDocs.length > 0) {
                console.log('🎉 有新通知:', newDocs.length, '条')
                onChange(newDocs)
              }
            }
          },
          onError: (err) => {
            console.error('❌ 监听错误:', err)
            // 5秒后自动重连
            setTimeout(() => {
              if (this.listeners.has(listenerId)) {
                this.watchNotifications(
                  this.listeners.get(listenerId).competitionId,
                  this.listeners.get(listenerId).onChange,
                  listenerId
                )
              }
            }, 5000)
          }
        })

      this.watchers.set(listenerId, watcher)
      this.listeners.set(listenerId, { competitionId, onChange })

      console.log('✅ 监听已建立:', listenerId)
      
      return watcher

    } catch (err) {
      console.error('❌ 创建监听失败:', err)
      throw err
    }
  }

  /**
   * 监听比赛状态变化
   * @param {string} competitionId - 比赛ID
   * @param {Function} onChange - 变化回调函数
   * @param {string} listenerId - 监听器唯一标识
   */
  async watchCompetition(competitionId, onChange, listenerId = 'competition') {
    const db = uniCloud.database()

    console.log('🔌 开始监听比赛状态:', { competitionId, listenerId })

    try {
      if (this.watchers.has(listenerId)) {
        this.close(listenerId)
      }

      const watcher = db.collection('arts_competition')
        .doc(competitionId)
        .watch({
          onChange: (snapshot) => {
            console.log('📊 比赛数据变化:', snapshot)
            
            if (snapshot.type === 'init') {
              console.log('✅ 比赛监听初始化完成')
              return
            }

            if (snapshot.docChanges && snapshot.docChanges.length > 0) {
              const latestDoc = snapshot.docChanges[snapshot.docChanges.length - 1].doc
              console.log('📋 最新比赛数据:', latestDoc)
              onChange(latestDoc)
            }
          },
          onError: (err) => {
            console.error('❌ 比赛监听错误:', err)
            setTimeout(() => {
              if (this.listeners.has(listenerId)) {
                this.watchCompetition(
                  this.listeners.get(listenerId).competitionId,
                  this.listeners.get(listenerId).onChange,
                  listenerId
                )
              }
            }, 5000)
          }
        })

      this.watchers.set(listenerId, watcher)
      this.listeners.set(listenerId, { competitionId, onChange })

      return watcher

    } catch (err) {
      console.error('❌ 创建比赛监听失败:', err)
      throw err
    }
  }

  /**
   * 关闭指定监听器
   * @param {string} listenerId - 监听器ID
   */
  close(listenerId) {
    console.log('⏹️ 关闭监听:', listenerId)
    
    const watcher = this.watchers.get(listenerId)
    if (watcher) {
      try {
        watcher.close()
      } catch (e) {
        console.warn('关闭监听失败:', e)
      }
      this.watchers.delete(listenerId)
      this.listeners.delete(listenerId)
    }
  }

  /**
   * 关闭所有监听器
   */
  closeAll() {
    console.log('⏹️ 关闭所有监听')
    
    for (const [listenerId] of this.watchers) {
      this.close(listenerId)
    }
  }
}

export default new RealtimeListener()
