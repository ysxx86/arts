'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, lastUpdate = 0 } = event
  if (!competitionId) return { success: false, message: '缺少 competitionId' }
  const competition = await db.collection('arts_competition').doc(competitionId).get()
  if (!competition.data) return { success: false, message: '比赛不存在' }
  const updatedAt = competition.data.updatedAt || 0
  const updated = updatedAt > lastUpdate
  let contestant = null, scores = []
  if (competition.data.currentContestantId && updated) {
    const cRes = await db.collection('arts_contestant').doc(competition.data.currentContestantId).get()
    contestant = cRes.data
    const sRes = await db.collection('arts_score').where({ contestantId: competition.data.currentContestantId, status: 'submitted' }).get()
    scores = sRes.data
  }
  return { success: true, updated, timestamp: updatedAt, contestant, submittedJudges: scores.map(s => s.judgeId) }
}