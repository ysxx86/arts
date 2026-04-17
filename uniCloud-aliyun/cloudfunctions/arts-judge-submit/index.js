'use strict';

function validateRequired(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return { valid: false, message: `${fieldName}不能为空` }
  }
  return { valid: true }
}

function validateNumber(value, fieldName, min, max) {
  if (typeof value !== 'number' || isNaN(value)) {
    return { valid: false, message: `${fieldName}必须是数字` }
  }
  if (value < min || value > max) {
    return { valid: false, message: `${fieldName}必须在${min}到${max}之间` }
  }
  return { valid: true }
}

function validateDimensions(dimensions) {
  if (!dimensions || typeof dimensions !== 'object') {
    return { valid: false, message: '评分维度数据无效' }
  }
  for (const key in dimensions) {
    const result = validateNumber(dimensions[key], `维度${key}`, 0, 10)
    if (!result.valid) {
      return result
    }
  }
  return { valid: true }
}

exports.main = async (event, context) => {
  const db = uniCloud.database()
  const { competitionId, contestantId, judgeId, judgeLabel, dimensions, totalScore } = event

  console.log('收到提交评分请求:', JSON.stringify({ competitionId, contestantId, judgeId, totalScore }))

  const requiredResult = validateRequired(competitionId, '比赛ID')
  if (!requiredResult.valid) return { success: false, message: requiredResult.message }

  const contestantResult = validateRequired(contestantId, '选手ID')
  if (!contestantResult.valid) return { success: false, message: contestantResult.message }

  const judgeResult = validateRequired(judgeId, '评委ID')
  if (!judgeResult.valid) return { success: false, message: judgeResult.message }

  const scoreResult = validateNumber(totalScore, '总分', 0, 100)
  if (!scoreResult.valid) return { success: false, message: scoreResult.message }

  let finalDimensions = dimensions
  if (!finalDimensions || typeof finalDimensions !== 'object' || Object.keys(finalDimensions).length === 0) {
    const ratio = Math.max(0, Math.min(1, (totalScore || 0) / 100))
    finalDimensions = {
      dim1: Number(((ratio * 9 + 1).toFixed(1))),
      dim2: Number(((ratio * 9 + 1).toFixed(1))),
      dim3: Number(((ratio * 9 + 1).toFixed(1))),
      dim4: Number(((ratio * 9 + 1).toFixed(1))),
      dim5: Number(((ratio * 9 + 1).toFixed(1)))
    }
  }

  try {
    const competitionRes = await db.collection('arts_competition').doc(competitionId).get()
    if (!competitionRes.data || (Array.isArray(competitionRes.data) && competitionRes.data.length === 0)) {
      return { success: false, message: '比赛不存在' }
    }
    const competition = Array.isArray(competitionRes.data) ? competitionRes.data[0] : competitionRes.data
    if (competition.status === 'completed') {
      return { success: false, message: '比赛已结束，无法提交分数' }
    }

    const existingRes = await db.collection('arts_score').where({ contestantId, judgeId }).limit(1).get()
    if (existingRes.data && existingRes.data.length > 0) {
      return { success: false, message: '您已提交过评分' }
    }

    const scoreData = {
      competitionId,
      contestantId,
      judgeId,
      judgeLabel: judgeLabel || judgeId,
      dimensions: finalDimensions,
      totalScore: totalScore || 0,
      status: 'submitted',
      createdAt: Date.now()
    }

    console.log('准备写入评分数据:', JSON.stringify(scoreData))

    const addRes = await db.collection('arts_score').add(scoreData)
    console.log('写入结果:', JSON.stringify(addRes))

    try {
      await db.collection('arts_notification').add({
        competitionId,
        contestantId,
        action: 'score_submitted',
        timestamp: Date.now(),
        readBy: []
      })
    } catch (notifyErr) {
      console.error('发送通知失败（不影响主流程）:', notifyErr)
    }

    return { success: true, id: addRes.id, message: '评分提交成功' }

  } catch (err) {
    console.error('提交分数异常:', err.message, err.stack)
    return { success: false, message: '提交失败: ' + err.message }
  }
}
