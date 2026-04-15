'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id } = event
  if (!id) return { success: false, message: '缺少 id' }
  await db.collection('arts_contestant').doc(id).remove()
  return { success: true }
}