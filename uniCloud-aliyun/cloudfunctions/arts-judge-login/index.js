'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { roomPassword, judgeId, judgeLabel, queryOnly } = event
  if (!roomPassword) return { success: false, message: '参数不完整' }
  const competition = await db.collection('arts_competition').where({
    roomPassword,
    status: db.command.in(['pending', 'active'])
  }).limit(1).get()
  if (!competition.data || competition.data.length === 0) return { success: false, message: '房间密码错误或比赛未开始' }
  const competitionData = competition.data[0]
  if (queryOnly) {
    return {
      success: true,
      id: competitionData._id,
      name: competitionData.name,
      type: competitionData.type,
      status: competitionData.status,
      judgesCount: competitionData.judgesCount,
      currentContestantId: competitionData.currentContestantId
    }
  }
  if (!judgeId) return { success: false, message: '请选择评委编号' }
  const sessionToken = 'arts_' + Date.now() + '_' + Math.random().toString(36).substr(2)
  await db.collection('arts_judge_session').add({ competitionId: competitionData._id, judgeId, judgeLabel: judgeLabel || judgeId, sessionToken, status: 'active', createdAt: Date.now() })
  return {
    success: true,
    competitionId: competitionData._id,
    id: competitionData._id,
    name: competitionData.name,
    type: competitionData.type,
    status: competitionData.status,
    judgesCount: competitionData.judgesCount,
    currentContestantId: competitionData.currentContestantId,
    sessionToken
  }
}