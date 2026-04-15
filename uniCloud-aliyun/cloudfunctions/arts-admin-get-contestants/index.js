'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, id } = event

  if (id) {
    const res = await db.collection('arts_contestant').doc(id).get()
    return { success: true, data: [res.data] }
  }

  if (!competitionId) {
    return { success: false, message: '缺少 competitionId' }
  }

  const res = await db.collection('arts_contestant')
    .where({ competitionId })
    .orderBy('orderNumber', 'asc')
    .get()

  return { success: true, data: res.data }
}
