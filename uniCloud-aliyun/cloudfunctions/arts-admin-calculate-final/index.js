'use strict';

function validateRequired(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return { valid: false, message: `${fieldName}不能为空` }
  }
  return { valid: true }
}

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { contestantId } = event

  const requiredResult = validateRequired(contestantId, '选手ID')
  if (!requiredResult.valid) {
    return { success: false, message: requiredResult.message }
  }

  try {
    const contestantRes = await db.collection('arts_contestant')
      .doc(contestantId)
      .get()

    const contestant = contestantRes.data && contestantRes.data.length
      ? contestantRes.data[0]
      : contestantRes.data

    if (!contestant) {
      return { success: false, message: '选手不存在' }
    }

    if (contestant.finalScore !== null && contestant.finalScore !== undefined) {
      return {
        success: true,
        finalScore: contestant.finalScore,
        submittedCount: 0,
        message: '已计算过最终成绩'
      }
    }

    const scoresRes = await db.collection('arts_score')
      .where({
        contestantId,
        status: 'submitted'
      })
      .get()

    const scores = scoresRes.data || []

    if (scores.length === 0) {
      return { success: false, message: '暂无评分' }
    }

    const totalScores = scores.map(s => s.totalScore)

    let finalScore
    if (totalScores.length <= 2) {
      finalScore = totalScores.reduce((a, b) => a + b, 0) / totalScores.length
    } else {
      const sorted = [...totalScores].sort((a, b) => a - b)
      finalScore = sorted.slice(1, -1).reduce((a, b) => a + b, 0) / (totalScores.length - 2)
    }

    finalScore = Math.round(finalScore * 100) / 100

    await db.collection('arts_contestant').doc(contestantId).update({
      finalScore,
      updatedAt: Date.now()
    })

    return {
      success: true,
      finalScore,
      submittedCount: totalScores.length
    }

  } catch (err) {
    console.error('计算最终成绩失败:', err)
    return { success: false, message: '计算失败: ' + err.message }
  }
}
