'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id } = event

  let query = db.collection('arts_competition').orderBy('createdAt', 'desc')

  if (id) {
    const res = await query.where({ _id: id }).limit(1).get()
    return { success: true, data: res.data }
  }

  const res = await query.get()
  return { success: true, data: res.data }
}
