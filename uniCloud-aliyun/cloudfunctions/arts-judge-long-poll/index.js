'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, lastTimestamp = 0, judgeId } = event
  
  if (!competitionId) {
    return { success: false, message: '缺少比赛ID' }
  }

  try {
    // 单次查询：查找新的通知（不等待）
    const query = {
      competitionId,
      timestamp: db.command.gt(lastTimestamp)
    }

    const notificationsRes = await db.collection('arts_notification')
      .where(query)
      .orderBy('timestamp', 'asc')
      .limit(10)
      .get()

    if (notificationsRes.data && notificationsRes.data.length > 0) {
      // 标记为已读
      const notificationIds = notificationsRes.data.map(n => n._id)
      
      await db.collection('arts_notification').where({
        _id: db.command.in(notificationIds)
      }).update({
        readBy: db.command.push(judgeId || 'anonymous')
      })

      // 获取最新的比赛信息
      const competitionRes = await db.collection('arts_competition')
        .doc(competitionId)
        .get()
      
      const competition = competitionRes.data[0] || competitionRes.data

      return {
        success: true,
        hasNewData: true,
        notifications: notificationsRes.data,
        currentContestantId: competition?.currentContestantId,
        currentContestantIndex: competition?.currentContestantIndex,
        timestamp: Date.now()
      }
    }

    // 无新数据
    return {
      success: true,
      hasNewData: false,
      timestamp: Date.now()
    }

  } catch (err) {
    console.error('查询通知失败:', err)
    return { 
      success: false, 
      message: '查询失败',
      timestamp: Date.now()
    }
  }
}
