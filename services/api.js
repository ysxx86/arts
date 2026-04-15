import { ADMIN_PASSWORD } from './config.js'
import cache from './cache'

function getAdminPassword() {
  return ADMIN_PASSWORD
}

function snakeToCamel(str) {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
}

function convertKeysToCamelCase(obj) {
  if (Array.isArray(obj)) {
    return obj.map(convertKeysToCamelCase)
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      const camelKey = snakeToCamel(key)
      acc[camelKey] = convertKeysToCamelCase(obj[key])
      return acc
    }, {})
  }
  return obj
}

async function callFunction(functionName, data = {}) {
  try {
    const res = await uniCloud.callFunction({
      name: functionName,
      data: data
    })
    return convertKeysToCamelCase(res.result)
  } catch (error) {
    console.error(`调用云函数 ${functionName} 失败:`, error)
    throw error
  }
}

export const competitionApi = {
  getAll: async () => {
    const cacheKey = 'competitions_all'
    return await cache.getOrSetAsync(cacheKey, async () => {
      const res = await callFunction('arts-admin-get-competitions', {})
      return res
    }, 5000)
  },

  getById: async (id, forceRefresh = false) => {
    const cacheKey = `competition_${id}`

    if (forceRefresh) {
      // 强制从服务器获取，不使用缓存
      const res = await callFunction('arts-admin-get-competitions', { id })
      return res.data?.[0] || null
    }

    return await cache.getOrSetAsync(cacheKey, async () => {
      const res = await callFunction('arts-admin-get-competitions', { id })
      return res.data?.[0] || null
    }, 3000)
  },

  create: async (data) => {
    cache.delete('competitions_all')
    return await callFunction('arts-admin-create-competition', data)
  },

  update: async (id, data) => {
    cache.delete(`competition_${id}`)
    cache.delete('competitions_all')
    return await callFunction('arts-admin-update-competition', { id, ...data })
  },

  delete: async (id) => {
    cache.delete(`competition_${id}`)
    cache.delete('competitions_all')
    return await callFunction('arts-admin-delete-competition', { id })
  },

  verifyPassword: async (roomPassword) => {
    return await callFunction('arts-judge-login', {
      roomPassword,
      queryOnly: true
    })
  }
}

export const contestantApi = {
  getByCompetition: async (competitionId) => {
    const cacheKey = `contestants_${competitionId}`
    return await cache.getOrSetAsync(cacheKey, async () => {
      const res = await callFunction('arts-admin-get-contestants', { competitionId })
      return res
    }, 5000)
  },

  getById: async (id) => {
    const cacheKey = `contestant_${id}`
    return await cache.getOrSetAsync(cacheKey, async () => {
      const res = await callFunction('arts-admin-get-contestants', { id })
      return res.data?.[0] || null
    }, 3000)
  },

  create: async (data) => {
    cache.delete(`contestants_${data.competitionId}`)
    return await callFunction('arts-admin-create-contestant', data)
  },

  batchCreate: async (competitionId, contestants) => {
    cache.delete(`contestants_${competitionId}`)
    return await callFunction('arts-admin-import-contestants', { competitionId, contestants })
  },

  update: async (id, data) => {
    cache.delete(`contestant_${id}`)
    if (data.competitionId) {
      cache.delete(`contestants_${data.competitionId}`)
    }
    return await callFunction('arts-admin-update-contestant', { id, ...data })
  },

  delete: async (id) => {
    cache.delete(`contestant_${id}`)
    return await callFunction('arts-admin-delete-contestant', { id })
  }
}

export const scoreApi = {
  getByContestant: async (contestantId) => {
    const res = await callFunction('arts-admin-get-scores', { contestantId })
    return res.data || []
  },

  getByCompetition: async (competitionId) => {
    const res = await callFunction('arts-admin-get-scores', { competitionId })
    return res.data || []
  },

  submit: async (data) => {
    return await callFunction('arts-judge-submit', data)
  },

  calculate: async (contestantId) => {
    return await callFunction('arts-admin-calculate-final', { contestantId })
  },

  check: async (contestantId) => {
    return await callFunction('arts-admin-get-scores', { contestantId })
  }
}

export const judgeApi = {
  login: async (roomPassword, judgeId, judgeLabel) => {
    return await callFunction('arts-judge-login', { roomPassword, judgeId, judgeLabel })
  },

  getCurrent: async (competitionId) => {
    return await callFunction('arts-judge-get-current', { competitionId })
  },

  longPoll: async (competitionId, lastTimestamp = 0, judgeId) => {
    return await callFunction('arts-judge-long-poll', { competitionId, lastTimestamp, judgeId })
  },

  check: async (contestantId) => {
    return await callFunction('arts-admin-get-scores', { contestantId })
  }
}

export const notificationApi = {
  send: async (competitionId, contestantId, action) => {
    return await callFunction('arts-admin-send-notification', { competitionId, contestantId, action })
  }
}

export const adminApi = {
  login: async (password) => {
    return await callFunction('arts-admin-login', { password })
  },

  setCurrent: async (competitionId, contestantId, index) => {
    return await callFunction('arts-admin-set-current', { competitionId, contestantId, index })
  }
}

export default {
  callFunction,
  competitionApi,
  contestantApi,
  scoreApi,
  judgeApi,
  adminApi
}
