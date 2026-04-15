'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, contestantId, action } = event
  
  if (!competitionId) {
    return { success: false, message: '缺少比赛ID' }
  }

  const notification = {
    competitionId,
    contestantId: contestantId || null,
    action: action || 'contestant_changed',
    timestamp: Date.now(),
    readBy: []
  }

  try {
    const res = await db.collection('arts_notification').add(notification)
    
    // 清理旧通知（保留最近100条）
    const oldNotifications = await db.collection('arts_notification')
      .where({ competitionId })
      .orderBy('timestamp', 'asc')
      .limit(50)
      .get()
    
    if (oldNotifications.data && oldNotifications.data.length > 0) {
      const idsToDelete = oldNotifications.data.map(item => item._id)
      await db.collection('arts_notification').where({
        _id: db.command.in(idsToDelete)
      }).remove()
    }
    
    return { 
      success: true, 
      notificationId: res.id,
      timestamp: notification.timestamp
    }
    
  } catch (err) {
    console.error('发送通知失败:', err)
    return { success: false, message: '发送通知失败' }
  }
}
