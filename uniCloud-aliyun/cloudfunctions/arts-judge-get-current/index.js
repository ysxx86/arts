'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId } = event
  if (!competitionId) return { success: false, message: '缺少 competitionId' }
  const competition = await db.collection('arts_competition').doc(competitionId).get()
  if (!competition.data) return { success: false, message: '比赛不存在' }
  const currentContestantId = competition.data.currentContestantId
  let contestant = null
  if (currentContestantId) {
    const cRes = await db.collection('arts_contestant').doc(currentContestantId).get()
    contestant = cRes.data
  }
  const scores = currentContestantId ? await db.collection('arts_score').where({ contestantId: currentContestantId, status: 'submitted' }).get() : { data: [] }
  return { success: true, competition: competition.data, contestant, submittedJudges: scores.data.map(s => s.judgeId) }
}