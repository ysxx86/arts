'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { name, type, roomPassword, judgesCount } = event

  if (!name || !type || !roomPassword) {
    return { success: false, message: '参数不完整' }
  }

  const existing = await db.collection('arts_competition').where({ roomPassword }).limit(1).get()
  if (existing.data && existing.data.length > 0) {
    return { success: false, message: '该房间密码已被使用，请使用其他密码' }
  }

  const res = await db.collection('arts_competition').add({
    name,
    type,
    status: 'pending',
    roomPassword,
    judgesCount: judgesCount || 5,
    currentContestantIndex: -1,
    createdAt: Date.now()
  })

  return { success: true, id: res.id }
}
