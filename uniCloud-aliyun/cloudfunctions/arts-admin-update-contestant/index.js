'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { id, ...updateData } = event

  if (!id) {
    return { success: false, message: '缺少 id' }
  }

  if (updateData.grade !== undefined) {
    updateData.group = updateData.grade <= 3 ? 'junior' : 'senior'
  }

  updateData.updatedAt = Date.now()

  await db.collection('arts_contestant').doc(id).update(updateData)

  return { success: true }
}
