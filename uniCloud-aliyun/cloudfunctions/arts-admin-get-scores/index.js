'use strict';
exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { contestantId, competitionId } = event

  let query = db.collection('arts_score')

  if (contestantId) {
    query = query.where({ contestantId })
  } else if (competitionId) {
    query = query.where({ competitionId })
  }

  const res = await query.get()

  return { success: true, data: res.data }
}
