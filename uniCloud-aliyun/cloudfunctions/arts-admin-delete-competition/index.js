'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, _id } = event
  const competitionId = id || _id
  if (!competitionId) return { success: false, message: '缺少 id' }
  await db.collection('arts_competition').doc(competitionId).remove()
  return { success: true }
}