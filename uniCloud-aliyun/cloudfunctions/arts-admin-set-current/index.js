'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, contestantId, index } = event

  if (!competitionId) {
    return { success: false, message: '缺少 competitionId' }
  }

  const updateData = {
    currentContestantId: contestantId || null,
    currentContestantIndex: index !== undefined ? index : -1,
    updatedAt: Date.now()
  }

  if (contestantId) {
    await db.collection('arts_contestant').doc(contestantId).update({ status: 'active' })
  }

  await db.collection('arts_competition').doc(competitionId).update(updateData)

  return { success: true }
}
