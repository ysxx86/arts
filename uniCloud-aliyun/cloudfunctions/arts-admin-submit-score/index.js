'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { contestantId, judgeId, judgeLabel, dimensions, totalScore } = event

  if (!contestantId || !judgeId || dimensions === undefined) {
    return { success: false, message: '参数不完整' }
  }

  const existing = await db.collection('arts_score')
    .where({ contestantId, judgeId })
    .limit(1)
    .get()

  if (existing.data && existing.data.length > 0) {
    return { success: false, message: '您已提交过评分' }
  }

  const res = await db.collection('arts_score').add({
    contestantId,
    judgeId,
    judgeLabel: judgeLabel || judgeId,
    dimensions,
    totalScore: totalScore || 0,
    status: 'submitted',
    createdAt: Date.now()
  })

  return { success: true, id: res.id }
}
