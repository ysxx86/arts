'use strict';

function validateRequired(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return { valid: false, message: `${fieldName}不能为空` }
  }
  return { valid: true }
}

function validateString(value, fieldName, minLength = 0, maxLength = 100) {
  if (typeof value !== 'string') {
    return { valid: false, message: `${fieldName}必须是字符串` }
  }
  if (value.length < minLength) {
    return { valid: false, message: `${fieldName}长度不能少于${minLength}个字符` }
  }
  if (value.length > maxLength) {
    return { valid: false, message: `${fieldName}长度不能超过${maxLength}个字符` }
  }
  return { valid: true }
}

function validateNumber(value, fieldName, min = -Infinity, max = Infinity) {
  if (typeof value !== 'number' || isNaN(value)) {
    return { valid: false, message: `${fieldName}必须是数字` }
  }
  if (value < min || value > max) {
    return { valid: false, message: `${fieldName}必须在${min}到${max}之间` }
  }
  return { valid: true }
}

function validateScore(score) {
  return validateNumber(score, '分数', 0, 10)
}

function validateDimensions(dimensions) {
  if (!dimensions || typeof dimensions !== 'object') {
    return { valid: false, message: '评分维度数据无效' }
  }

  for (const key in dimensions) {
    const result = validateScore(dimensions[key])
    if (!result.valid) {
      return { valid: false, message: `维度${key}: ${result.message}` }
    }
  }

  return { valid: true }
}

function validateCompetitionStatus(competition, action) {
  if (!competition) {
    return { valid: false, message: '比赛不存在' }
  }

  if (competition.status === 'completed') {
    return { valid: false, message: '比赛已结束，无法执行此操作' }
  }

  if (action === 'submit_score' && competition.status !== 'active') {
    return { valid: false, message: '比赛未开始，无法提交分数' }
  }

  return { valid: true }
}

module.exports = {
  validateRequired,
  validateString,
  validateNumber,
  validateScore,
  validateDimensions,
  validateCompetitionStatus
}
