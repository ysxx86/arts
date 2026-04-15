'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, contestants } = event
  if (!competitionId || !contestants || !Array.isArray(contestants)) return { success: false, message: '参数错误' }
  const toAdd = contestants.map((c, index) => ({
    competitionId, name: c.name, grade: c.grade || 1,
    group: c.grade <= 3 ? 'junior' : 'senior',
    programName: c.programName, programType: c.programType || '',
    orderNumber: c.orderNumber || (index + 1), school: c.school || '',
    finalScore: null, rank: null, status: 'pending', createdAt: Date.now()
  }))
  const res = await db.collection('arts_contestant').add(toAdd)
  return { success: true, count: toAdd.length, ids: res.ids }
}