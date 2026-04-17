<template>
  <view class="competition-layout">
    <AdminSidebar :competitionId="competitionId" currentKey="competition" @logout="handleLogout" />
    <view class="main-wrapper">
      <view class="page-header">
        <view class="header-top">
          <view class="header-actions">
            <button class="btn btn-header" @click="goToContestants">
              <text class="btn-icon">👥</text>
              <text>管理选手</text>
            </button>
            <button
              class="btn btn-header success"
              :disabled="!competition || competition.status === 'pending'"
              @click="goToScores"
            >
              <text class="btn-icon">📊</text>
              <text>查看成绩</text>
            </button>
          </view>
          <view v-if="competition" class="status-badge" :class="competition.status">
            <text class="status-dot"></text>
            <text>{{ getStatusText(competition.status) }}</text>
          </view>
        </view>

        <view class="header-info">
          <view class="title-section">
            <text class="page-title">🎯 比赛控制</text>
            <text v-if="competition" class="comp-name">{{ competition.name }}</text>
          </view>
          <view v-if="competition" class="progress-info">
            <text class="progress-text">{{ progress.current }} / {{ progress.total }}</text>
            <text class="progress-label">已完成评分</text>
          </view>
        </view>
      </view>

    <view class="main-layout">
      <view class="main-area">
        <view class="contestant-display-card" :class="{ empty: !currentContestant }">
          <template v-if="currentContestant">
            <view class="display-header">
              <view class="order-badge" :class="currentContestant.group">
                第 {{ currentContestant.orderNumber }} 位
              </view>
              <view class="type-badge">
                <text>{{ competitionTypeIcon }}</text>
                <text>{{ competitionTypeName }}</text>
              </view>
            </view>

            <view class="display-main">
              <text class="contestant-name">{{ currentContestant.name }}</text>
              <text class="contestant-program">{{ currentContestant.programName }}</text>
            </view>

            <view class="display-meta">
              <view class="meta-tag" :class="currentContestant.group">
                {{ currentContestant.group === 'junior' ? '小低组' : '小高组' }}
              </view>
              <text class="meta-text">{{ currentContestant.grade }}年级</text>
              <text v-if="currentContestant.school" class="meta-text">{{ currentContestant.school }}</text>
            </view>
          </template>

          <template v-else>
            <text class="empty-icon">🎯</text>
            <text class="empty-text">暂无选手信息</text>
            <button v-if="contestants.length > 0 && competition?.status !== 'active'" class="btn btn-primary" @click="handleStartCompetition">
              开始比赛
            </button>
          </template>
        </view>

        <view v-if="currentContestant" class="judges-status-card">
          <view class="card-header">
            <text class="card-title">👨‍⚖️ 评委提交状态</text>
            <view class="submit-summary" :class="{ complete: allJudgesSubmitted }">
              <text class="summary-count">{{ submittedCount }}/{{ totalJudges }}</text>
              <text class="summary-text">{{ allJudgesSubmitted ? '全部提交' : '待提交' }}</text>
            </view>
          </view>

          <view class="judges-grid">
            <view
              v-for="judge in judgesStatusList"
              :key="judge.label"
              class="judge-item"
              :class="{ submitted: judge.submitted }"
            >
              <view class="judge-avatar">
                <text v-if="judge.submitted" class="avatar-check">✓</text>
                <text v-else class="avatar-num">{{ judge.index }}</text>
              </view>
              <text class="judge-label">{{ judge.label }}</text>
              <text v-if="judge.score" class="judge-score">{{ judge.score.toFixed(1) }}</text>
              <text v-else class="judge-pending">待评分</text>
            </view>

            <view class="judge-item refresh-item" @click="handleRefreshScores">
              <view class="judge-avatar refresh-avatar">
                <text class="avatar-refresh">{{ refreshingScores ? '⏳' : '🔄' }}</text>
              </view>
              <text class="judge-label refresh-label">刷新</text>
            </view>
          </view>

          <view v-if="allJudgesSubmitted && currentContestantScore" class="final-score-alert">
            <text class="alert-icon">🎉</text>
            <view class="alert-content">
              <text class="alert-title">所有评委已提交</text>
              <text class="alert-score">{{ currentContestantScore.toFixed(2) }} 分</text>
            </view>
          </view>
        </view>

        <view class="control-panel-card">
          <text class="card-title">⚙️ 比赛控制</text>

          <view class="next-contestant-section">
            <button
              class="btn btn-next"
              :disabled="!canGoNext"
              @click="handleNext"
            >
              <text class="btn-text">下一位选手</text>
              <text class="btn-arrow">→</text>
            </button>
            <text v-if="isLastContestant" class="hint-text">⚠️ 已是最后一位选手</text>
          </view>

          <view class="control-buttons">
            <button
              class="btn btn-control"
              :class="{ active: competition?.status === 'active' }"
              :disabled="competition?.status === 'active' || contestants.length === 0"
              @click="handleStartCompetition"
            >
              <text class="btn-icon">▶️</text>
              <text class="btn-label">开始</text>
            </button>
            <button
              class="btn btn-control"
              @click="handleTogglePause"
            >
              <text class="btn-icon">{{ isPaused ? '▶️' : '⏸️' }}</text>
              <text class="btn-label">{{ isPaused ? '继续' : '暂停' }}</text>
            </button>
            <button
              class="btn btn-control danger"
              :disabled="!competition || contestants.length === 0"
              @click="handleEndCompetition"
            >
              <text class="btn-icon">✅</text>
              <text class="btn-label">结束</text>
            </button>
          </view>
        </view>
      </view>

      <view class="sidebar">
        <view class="sidebar-card">
          <view class="sidebar-header">
            <text>📋 选手列表</text>
            <text class="count-badge">{{ contestants.length }}</text>
          </view>

          <scroll-view scroll-y class="contestant-list">
            <view
              v-for="(c, index) in contestants"
              :key="getContestantId(c)"
              class="list-item"
              :class="{
                active: isCurrentContestant(c),
                completed: c.finalScore != null
              }"
              @click="goToContestantByIndex(index)"
            >
              <view class="item-order" :class="{ done: c.finalScore != null }">
                {{ String(c.orderNumber).padStart(2, '0') }}
              </view>
              <view class="item-info">
                <text class="item-name">{{ c.name }}</text>
                <text class="item-program">{{ c.programName }}</text>
              </view>
              <view class="item-status">
                <text v-if="c.finalScore != null" class="status-badge done">✓</text>
                <text v-else-if="isCurrentContestant(c)" class="status-badge active">⏳</text>
                <text v-else class="status-badge">○</text>
              </view>
            </view>
          </scroll-view>
        </view>
      </view>
    </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { competitionApi, scoreApi, contestantApi, notificationApi } from '@/services/api'
import realtime from '@/services/realtime'
import AdminSidebar from '@/components/AdminSidebar.vue'

const competitionId = ref('')
const loading = ref(false)
const refreshingScores = ref(false)
const competition = ref(null)
const contestants = ref([])
const currentContestant = ref(null)
const isPaused = ref(false)
const currentScores = ref([])

// 实时监听
let realtimeListenerId = null

function getUrlParam(paramName) {
  const url = window.location.href
  const urlObj = new URL(url)
  return urlObj.searchParams.get(paramName) || ''
}

function getCompetitionId(comp) {
  return comp?.id || comp?._id || comp?.Id || ''
}

function getContestantId(contestant) {
  return contestant?.id || contestant?._id || contestant?.Id || ''
}

function isCurrentContestant(c) {
  const currentId = getContestantId(currentContestant.value)
  const cId = getContestantId(c)
  return cId === currentId
}

const progress = computed(() => {
  const total = contestants.value.length
  const scored = contestants.value.filter(c => c.finalScore != null).length
  return { current: scored, total }
})

const isLastContestant = computed(() => {
  if (!currentContestant.value || contestants.value.length === 0) return false
  const currentId = getContestantId(currentContestant.value)
  const currentIndex = contestants.value.findIndex(c => getContestantId(c) === currentId)
  return currentIndex === contestants.value.length - 1
})

const totalJudges = computed(() => competition.value?.judgesCount || 5)

const judgesStatusList = computed(() => {
  const list = []
  const count = totalJudges.value
  for (let i = 1; i <= count; i++) {
    const label = `评委${i}`
    const scoreObj = currentScores.value.find(s => s.judgeLabel === label && s.status === 'submitted')
    list.push({
      label,
      index: i,
      submitted: !!scoreObj,
      score: scoreObj?.totalScore
    })
  }
  return list
})

const submittedCount = computed(() => judgesStatusList.value.filter(j => j.submitted).length)
const allJudgesSubmitted = computed(() => submittedCount.value >= totalJudges.value)

const canGoNext = computed(() => {
  if (!currentContestant.value) return false
  if (isLastContestant.value) return false
  // 必须所有评委都提交后才能切换
  return allJudgesSubmitted.value
})

const currentContestantScore = computed(() => {
  if (!currentContestant.value || !allJudgesSubmitted.value) return null
  const scores = currentScores.value.filter(s => s.status === 'submitted')
  if (scores.length === 0) return null
  return calculateFinalScoreFromScores(scores)
})

const competitionTypeName = computed(() => {
  if (!competition.value) return ''
  const names = { vocal: '声乐', dance: '舞蹈', instrumental: '器乐' }
  return names[competition.value.type] || ''
})

const competitionTypeIcon = computed(() => {
  if (!competition.value) return '🏆'
  const icons = { vocal: '🎤', dance: '💃', instrumental: '🎻' }
  return icons[competition.value.type] || '🏆'
})

onMounted(async () => {
  console.log('=== 页面加载 ===')
  console.log('当前URL:', window.location.href)

  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage.options || {}

  console.log('页面options:', options)

  competitionId.value = options.id || getUrlParam('id') || ''

  console.log('最终competitionId:', competitionId.value)
  console.log('competitionId类型:', typeof competitionId.value)
  console.log('competitionId长度:', competitionId.value.length)

  if (!competitionId.value) {
    console.error('❌ 无法获取比赛ID！')
    console.error('可能的原因：')
    console.error('1. URL中缺少id参数')
    console.error('2. 页面跳转时未正确传递参数')
    uni.showModal({
      title: '错误',
      content: '缺少比赛ID参数，请从仪表板重新进入',
      showCancel: false,
      success: () => {
        uni.navigateBack()
      }
    })
    return
  }

  await loadCompetitionData()

  // 🚀 启动实时监听（监听评委提交分数）
  startRealtimeListener()
})

onUnmounted(() => {
  // ⏹️ 关闭实时监听
  stopRealtimeListener()
})

// ✨ 实时监听：当评委提交分数时自动更新
async function startRealtimeListener() {
  console.log('🚀 启动比赛控制页面实时监听...')
  
  realtimeListenerId = 'admin_competition_' + Date.now()
  
  try {
    await realtime.watchNotifications(
      competitionId.value,
      async (notifications) => {
        console.log('🎉 比赛控制收到实时通知:', notifications)
        
        for (const notification of notifications) {
          if (notification.action === 'score_submitted') {
            console.log('📊 有评委提交了分数，刷新数据')
            
            // 刷新当前选手的分数
            if (currentContestant.value) {
              await loadCurrentScores()
            }
            
            uni.showToast({
              title: '有新的评分',
              icon: 'none',
              duration: 1000
            })
          } else if (notification.action === 'contestant_changed') {
            console.log('🔄 检测到选手切换（可能是其他管理员操作）')
            // 刷新整个页面数据
            await loadCompetitionData()
          }
        }
      },
      realtimeListenerId
    )
    
    console.log('✅ 比赛控制页面实时监听已启动（零消耗模式）')
    
  } catch (err) {
    console.error('❌ 启动实时监听失败:', err)
  }
}

function stopRealtimeListener() {
  if (realtimeListenerId) {
    console.log('⏹️ 关闭比赛控制页面实时监听:', realtimeListenerId)
    realtime.close(realtimeListenerId)
    realtimeListenerId = null
  }
}

async function loadCompetitionData() {
  loading.value = true
  try {
    console.log('=== 开始加载比赛数据 ===')
    console.log('competitionId:', competitionId.value)

    const comp = await competitionApi.getById(competitionId.value)
    console.log('获取到的比赛信息:', comp)
    console.log('比赛信息类型:', typeof comp)

    if (!comp) {
      console.error('❌ 比赛信息为空！competitionId:', competitionId.value)
      uni.showToast({ title: '比赛不存在或已被删除', icon: 'none' })
      return
    }

    competition.value = comp
    console.log('✅ 比赛信息已设置:', comp.name, '状态:', comp.status)

    const res = await contestantApi.getByCompetition(competitionId.value)
    console.log('选手列表响应:', res)
    contestants.value = res.data || []
    console.log('✅ 选手列表已加载，数量:', contestants.value.length)

    if (contestants.value.length > 0) {
      console.log('第一位选手的ID字段:', {
        id: contestants.value[0].id,
        _id: contestants.value[0]._id,
        Id: contestants.value[0].Id
      })
    }

    if (comp.currentContestantId) {
      console.log('当前选手ID:', comp.currentContestantId)
      const contestant = contestants.value.find(c => c.Id === comp.currentContestantId || c._id === comp.currentContestantId || c.id === comp.currentContestantId)
      if (contestant) {
        console.log('✅ 找到当前选手:', contestant.name)
        currentContestant.value = contestant
        await loadCurrentScores()
      } else {
        console.warn('⚠️ 未找到匹配的选手，currentContestantId:', comp.currentContestantId)
        console.warn('可用选手IDs:', contestants.value.map(c => ({ id: c.id, _id: c._id, Id: c.Id })))
      }
    } else {
      console.log('ℹ️ currentContestantId为空，比赛尚未开始')
    }

    console.log('=== 数据加载完成 ===')
  } catch (err) {
    console.error('❌ 加载比赛数据失败:', err)
    console.error('错误详情:', {
      message: err.message,
      stack: err.stack,
      competitionId: competitionId.value
    })
    uni.showToast({ title: '加载比赛失败: ' + (err.message || '未知错误'), icon: 'none', duration: 3000 })
  } finally {
    loading.value = false
  }
}

async function loadCurrentScores() {
  if (!currentContestant.value) return
  try {
    const contestantId = currentContestant.value.Id || currentContestant.value._id || currentContestant.value.id
    const scores = await scoreApi.getByContestant(contestantId)
    currentScores.value = scores
  } catch {
    currentScores.value = []
  }
}

async function handleRefreshScores() {
  if (refreshingScores.value) return
  refreshingScores.value = true
  try {
    await loadCurrentScores()
    uni.showToast({ title: '已刷新', icon: 'success', duration: 800 })
  } finally {
    refreshingScores.value = false
  }
}

function getStatusText(status) {
  const map = { pending: '未开始', active: '进行中', completed: '已结束' }
  return map[status] || status
}

function calculateFinalScoreFromScores(scores) {
  if (scores.length === 0) return 0
  const totalScores = scores.map(s => s.totalScore).sort((a, b) => a - b)
  if (totalScores.length <= 2) {
    return Number((totalScores.reduce((a, b) => a + b, 0) / totalScores.length).toFixed(2))
  }
  const trimmed = totalScores.slice(1, -1)
  return Number((trimmed.reduce((a, b) => a + b, 0) / trimmed.length).toFixed(2))
}

async function handleNext() {
  if (!canGoNext.value) {
    if (!allJudgesSubmitted.value) {
      uni.showModal({
        title: '无法切换选手',
        content: `还有 ${totalJudges.value - submittedCount.value} 位评委未完成评分，请等待所有评委提交后再切换`,
        showCancel: false,
        confirmColor: '#f56c6c'
      })
      // 发送提醒通知给未评分的评委
      try {
        await notificationApi.send(competitionId.value, getContestantId(currentContestant.value), 'judge_reminder')
      } catch(e) {}
    }
    return
  }
  try {
    const currentId = getContestantId(currentContestant.value)
    const currentIndex = contestants.value.findIndex(c => getContestantId(c) === currentId)
    const nextIndex = currentIndex + 1
    if (nextIndex < contestants.value.length) {
      // 🎯 先计算当前选手的最终成绩
      if (currentContestant.value && currentId) {
        console.log('计算当前选手最终成绩:', currentId, currentContestant.value.name)
        try {
          const calcResult = await scoreApi.calculate(currentId)
          console.log('成绩计算结果:', calcResult)
          if (calcResult.success) {
            uni.showToast({
              title: `${currentContestant.value.name} 成绩: ${calcResult.finalScore}分`,
              icon: 'none',
              duration: 2000
            })
          }
        } catch (calcErr) {
          console.error('计算成绩失败:', calcErr)
        }
      }

      const nextCont = contestants.value[nextIndex]
      currentContestant.value = nextCont
      if (competition.value) {
        const compId = getCompetitionId(competition.value)
        const nextContestantId = getContestantId(nextCont)
        console.log('切换到下一位选手:', {
          competitionId: compId,
          currentContestantId: nextContestantId,
          contestantName: nextCont.name
        })
        const result = await competitionApi.update(compId, { currentContestantId: nextContestantId })
        console.log('切换结果:', result)

        // 📢 发送通知给所有评委
        try {
          await notificationApi.send(compId, nextContestantId, 'contestant_changed')
          console.log('✅ 已发送选手变更通知')
        } catch (notifyErr) {
          console.error('发送通知失败:', notifyErr)
        }
      }
      await loadCurrentScores()
      uni.showToast({ title: `已切换至第 ${nextCont.orderNumber} 位：${nextCont.name}`, icon: 'none' })
    }
  } catch (err) {
    console.error('切换选手失败:', err)
    uni.showToast({ title: '切换选手失败', icon: 'none' })
  }
}

async function goToContestantByIndex(index) {
  const contestant = contestants.value[index]
  if (!contestant) return

  currentContestant.value = contestant
  await loadCurrentScores()

  if (competition.value) {
    const compId = getCompetitionId(competition.value)
    const contestantId = getContestantId(contestant)
    try {
      await competitionApi.update(compId, { currentContestantId: contestantId })
      console.log('✅ 已同步切换选手到数据库:', contestant.name)
    } catch (err) {
      console.error('❌ 同步选手切换失败:', err)
    }
  }
}

async function handleStartCompetition() {
  if (contestants.value.length === 0) {
    uni.showToast({ title: '请先添加选手', icon: 'none' })
    return
  }
  uni.showModal({
    title: '开始比赛',
    content: '确定要开始比赛吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          currentContestant.value = contestants.value[0]
          if (competition.value) {
            const compId = getCompetitionId(competition.value)
            const firstContestantId = getContestantId(contestants.value[0])
            console.log('开始比赛，更新数据库:', {
              competitionId: compId,
              currentContestantId: firstContestantId,
              status: 'active'
            })
            const result = await competitionApi.update(compId, {
              currentContestantId: firstContestantId,
              status: 'active'
            })
            console.log('更新结果:', result)

            // 📢 发送比赛开始通知
            try {
              await notificationApi.send(compId, firstContestantId, 'competition_started')
              console.log('✅ 已发送比赛开始通知')
            } catch (notifyErr) {
              console.error('发送通知失败:', notifyErr)
            }

            if (result.success) {
              competition.value = { ...competition.value, status: 'active' }
              isPaused.value = false
              uni.showToast({ title: '比赛已开始', icon: 'success' })
            } else {
              uni.showToast({ title: result.message || '开始比赛失败', icon: 'none' })
            }
          }
        } catch (err) {
          console.error('开始比赛失败:', err)
          uni.showToast({ title: '开始比赛失败，请检查云函数是否已上传', icon: 'none' })
        }
      }
    }
  })
}

function handleTogglePause() {
  isPaused.value = !isPaused.value
  uni.showToast({ title: isPaused.value ? '比赛已暂停' : '比赛继续', icon: 'none' })
}

async function handleEndCompetition() {
  uni.showModal({
    title: '结束比赛',
    content: '确定要结束比赛吗？结束后将自动计算所有选手成绩！',
    success: async (res) => {
      if (res.confirm) {
        try {
          console.log('开始计算所有选手最终成绩...')
          let calculatedCount = 0
          let failedCount = 0
          const results = []

          for (const contestant of contestants.value) {
            const cId = getContestantId(contestant)
            if (!cId) continue

            try {
              const result = await scoreApi.calculate(cId)
              if (result && result.success) {
                calculatedCount++
                results.push(`${contestant.name}: ${result.finalScore}分`)
                console.log(`✅ ${contestant.name} 成绩: ${result.finalScore}`)
              } else {
                failedCount++
                const msg = (result && result.message) || '未知错误'
                console.warn(`⚠️ ${contestant.name} 计算失败: ${msg}`)
              }
            } catch (err) {
              failedCount++
              console.error(`❌ ${contestant.name} 异常:`, err.message || err)
            }

            await new Promise(resolve => setTimeout(resolve, 100))
          }

          const compId = getCompetitionId(competition.value)
          await competitionApi.update(compId, { status: 'completed' })
          competition.value = { ...competition.value, status: 'completed' }

          let toastMsg = `比赛已结束！`
          if (calculatedCount > 0) {
            toastMsg += `\n成功${calculatedCount}个`
          }
          if (failedCount > 0) {
            toastMsg += `\n失败${failedCount}个（请检查云函数是否已上传）`
          }
          uni.showToast({ title: toastMsg, icon: 'success', duration: 3000 })
        } catch (err) {
          console.error('结束比赛失败:', err)
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }
    }
  })
}

function handleLogout() {
  uni.removeStorageSync('arts_admin_token')
  uni.redirectTo({ url: '/pages/admin/login/login' })
}

function goToContestants() {
  uni.navigateTo({ url: `/pages/admin/contestants/contestants?competitionId=${competitionId.value}` })
}

function goToScores() {
  uni.navigateTo({ url: `/pages/admin/scores/scores?competitionId=${competitionId.value}` })
}
</script>

<style scoped>
.competition-layout {
  display: flex;
  min-height: 100vh;
  background: #f8fafc;
}

.main-wrapper {
  flex: 1;
  margin-left: 240rpx;
  padding: 24rpx;
  min-width: 0;
}

.page-header {
  background: white;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.header-actions {
  display: flex;
  gap: 12rpx;
}

.btn-header {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 20rpx;
  background: white;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
  transition: all 0.2s;
}

.btn-header:active {
  transform: scale(0.96);
}

.btn-header.success {
  background: linear-gradient(135deg, #10b981, #34d399);
  color: white;
  border: none;
}

.btn-header[disabled] {
  opacity: 0.5;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.status-badge.pending {
  background: #fef3c7;
  color: #d97706;
}

.status-badge.active {
  background: #ecfdf5;
  color: #059669;
}

.status-badge.completed {
  background: #e0e7ff;
  color: #4f46e5;
}

.status-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: currentColor;
}

.status-badge.active .status-dot {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.title-section {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #111827;
}

.comp-name {
  font-size: 28rpx;
  color: #6b7280;
}

.progress-info {
  text-align: right;
}

.progress-text {
  display: block;
  font-size: 36rpx;
  font-weight: 800;
  color: #4f46e5;
}

.progress-label {
  font-size: 22rpx;
  color: #9ca3af;
}

.main-layout {
  display: flex;
  gap: 20rpx;
}

.main-area {
  flex: 1;
  min-width: 0;
}

.sidebar {
  width: 500rpx;
  flex-shrink: 0;
}

.contestant-display-card {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 24rpx;
  padding: 32rpx;
  color: white;
  margin-bottom: 20rpx;
}

.contestant-display-card.empty {
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 280rpx;
  padding: 48rpx;
}

.empty-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #6b7280;
  margin-bottom: 24rpx;
}

.display-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.order-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.order-badge.junior {
  background: rgba(16, 185, 129, 0.3);
}

.order-badge.senior {
  background: rgba(245, 158, 11, 0.3);
}

.type-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.15);
  padding: 8rpx 16rpx;
  border-radius: 16rpx;
  font-size: 22rpx;
}

.display-main {
  text-align: center;
  margin-bottom: 24rpx;
}

.contestant-name {
  font-size: 56rpx;
  font-weight: 800;
  display: block;
  margin-bottom: 12rpx;
  letter-spacing: 2rpx;
}

.contestant-program {
  font-size: 30rpx;
  opacity: 0.9;
  display: block;
}

.display-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
}

.meta-tag {
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
}

.meta-tag.junior {
  background: rgba(16, 185, 129, 0.3);
}

.meta-tag.senior {
  background: rgba(245, 158, 11, 0.3);
}

.meta-text {
  font-size: 24rpx;
  opacity: 0.8;
}

.judges-status-card {
  background: white;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.card-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
}

.submit-summary {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 16rpx;
  border-radius: 16rpx;
  background: #fef3c7;
  color: #d97706;
}

.submit-summary.complete {
  background: #ecfdf5;
  color: #059669;
}

.summary-count {
  font-size: 26rpx;
  font-weight: 700;
}

.summary-text {
  font-size: 22rpx;
}

.judges-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140rpx, 1fr));
  gap: 16rpx;
}

.judge-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 16rpx;
  background: #f9fafb;
  border-radius: 16rpx;
  border: 2rpx solid transparent;
}

.judge-item.submitted {
  background: #ecfdf5;
  border-color: #10b981;
}

.judge-avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e5e7eb, #d1d5db);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
  font-size: 28rpx;
  font-weight: 700;
}

.judge-item.submitted .judge-avatar {
  background: linear-gradient(135deg, #10b981, #34d399);
}

.avatar-check {
  font-size: 32rpx;
}

.avatar-num {
  font-size: 28rpx;
}

.judge-label {
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
  margin-bottom: 4rpx;
}

.judge-score {
  font-size: 28rpx;
  font-weight: 700;
  color: #4f46e5;
}

.judge-pending {
  font-size: 20rpx;
  color: #9ca3af;
}

.refresh-item {
  background: #eef2ff;
  border: 2rpx dashed #c7d2fe;
  cursor: pointer;
  transition: all 0.2s;
}

.refresh-item:active {
  background: #e0e7ff;
  border-color: #a5b4fc;
}

.refresh-avatar {
  background: linear-gradient(135deg, #6366f1, #8b5cf6) !important;
}

.avatar-refresh {
  font-size: 28rpx;
}

.refresh-label {
  color: #4f46e5 !important;
}

.final-score-alert {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-top: 20rpx;
  padding: 20rpx;
  background: linear-gradient(135deg, #ecfdf5, #d1fae5);
  border-radius: 16rpx;
}

.alert-icon {
  font-size: 48rpx;
}

.alert-content {
  display: flex;
  flex-direction: column;
}

.alert-title {
  font-size: 24rpx;
  color: #059669;
}

.alert-score {
  font-size: 36rpx;
  font-weight: 800;
  color: #059669;
}

.control-panel-card {
  background: white;
  border-radius: 20rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.next-contestant-section {
  margin-bottom: 24rpx;
}

.btn-next {
  width: 100%;
  height: 100rpx;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  border: none;
  border-radius: 16rpx;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  transition: all 0.2s;
}

.btn-next:active {
  transform: scale(0.98);
  opacity: 0.9;
}

.btn-next[disabled] {
  background: #d1d5db;
}

.btn-text {
  font-size: 32rpx;
  font-weight: 700;
}

.btn-arrow {
  font-size: 32rpx;
}

.hint-text {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: #f59e0b;
  margin-top: 12rpx;
}

.control-buttons {
  display: flex;
  gap: 16rpx;
}

.btn-control {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24rpx 16rpx;
  background: #f9fafb;
  border: none;
  border-radius: 16rpx;
  transition: all 0.2s;
}

.btn-control:active {
  transform: scale(0.96);
}

.btn-control.active {
  background: #ecfdf5;
}

.btn-control.danger {
  background: #fef2f2;
}

.btn-icon {
  font-size: 36rpx;
  margin-bottom: 8rpx;
}

.btn-label {
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
}

.sidebar-card {
  background: white;
  border-radius: 20rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
}

.count-badge {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  padding: 4rpx 16rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
}

.contestant-list {
  max-height: 500rpx;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  border-radius: 12rpx;
  margin-bottom: 8rpx;
  border: 2rpx solid transparent;
}

.list-item:last-child {
  margin-bottom: 0;
}

.list-item.active {
  background: #eef2ff;
  border-color: #4f46e5;
}

.list-item.completed {
  opacity: 0.6;
}

.item-order {
  width: 48rpx;
  height: 48rpx;
  border-radius: 12rpx;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 24rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.item-order.done {
  background: #ecfdf5;
  color: #10b981;
}

.list-item.active .item-order {
  background: #4f46e5;
  color: white;
}

.item-info {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.item-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}

.item-program {
  font-size: 22rpx;
  color: #9ca3af;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.item-status {
  flex-shrink: 0;
}

.status-badge {
  font-size: 28rpx;
}

.status-badge.done {
  color: #10b981;
}

.status-badge.active {
  color: #4f46e5;
}

@media (max-width: 800rpx) {
  .main-layout {
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
  }

  .main-wrapper {
    margin-left: 100rpx;
  }

  .header-actions {
    flex-wrap: wrap;
    gap: 8rpx;
  }

  .btn-header {
    padding: 10rpx 16rpx;
    font-size: 22rpx;
  }
}
</style>