'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, ...updateData } = event

  if (!id) {
    return { success: false, message: '缺少比赛ID' }
  }

  const competition = await db.collection('arts_competition').doc(id).get()
  if (!competition.data) {
    return { success: false, message: '比赛不存在' }
  }

  const allowedFields = ['name', 'type', 'status', 'roomPassword', 'judgesCount', 'currentContestantId', 'currentContestantIndex']
  const filteredData = {}

  for (const key of allowedFields) {
    if (updateData[key] !== undefined) {
      filteredData[key] = updateData[key]
    }
  }

  if (Object.keys(filteredData).length === 0) {
    return { success: false, message: '没有需要更新的字段' }
  }

  filteredData.updatedAt = Date.now()

  await db.collection('arts_competition').doc(id).update(filteredData)

  return { success: true }
}
