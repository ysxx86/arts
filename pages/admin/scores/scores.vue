<template>
  <view class="scores-layout">
    <AdminSidebar :competitionId="competitionId" currentKey="scores" @logout="handleLogout" />
    <view class="main-wrapper">
    <view class="page-header">
      <view class="header-top">
        <view class="header-actions">
          <button class="refresh-btn" :class="{ loading: refreshing }" @click="handleRefresh" :disabled="refreshing">
            <text v-if="refreshing" class="btn-icon">⏳</text>
            <text v-else class="btn-icon">🔄</text>
            <text class="btn-text">{{ refreshing ? '刷新中...' : '刷新数据' }}</text>
          </button>
          <button class="export-btn" @click="handleExport" :disabled="contestants.length === 0">
            <text class="btn-icon">📥</text>
            <text class="btn-text">导出Excel</text>
          </button>
          <button class="mode-toggle-btn" :class="{ active: compactMode }" @click="compactMode = !compactMode">
            <text class="btn-icon">{{ compactMode ? '📋' : '📊' }}</text>
            <text class="btn-text">{{ compactMode ? '详细' : '简洁' }}</text>
          </button>
        </view>
      </view>

      <view class="header-info">
        <view class="title-section">
          <text class="page-title">📊 成绩统计</text>
          <view v-if="competition" class="competition-tag">
            <text class="tag-icon">{{ getCompetitionIcon }}</text>
            <text class="tag-name">{{ competition.name }}</text>
          </view>
        </view>
        <view class="stats-summary">
          <view class="summary-item">
            <text class="summary-value">{{ contestants.length }}</text>
            <text class="summary-label">选手</text>
          </view>
          <view class="summary-divider"></view>
          <view class="summary-item">
            <text class="summary-value success">{{ totalSubmittedCount }}</text>
            <text class="summary-label">已评</text>
          </view>
          <view class="summary-divider"></view>
          <view class="summary-item">
            <text class="summary-value">{{ averageScore.toFixed(1) }}</text>
            <text class="summary-label">均分</text>
          </view>
          <view class="summary-divider"></view>
          <view class="summary-item">
            <text class="summary-value info">{{ lastUpdateTime }}</text>
            <text class="summary-label">刷新于</text>
          </view>
        </view>
      </view>
    </view>

    <view class="group-tabs">
      <view
        v-for="tab in groupTabs"
        :key="tab.key"
        class="group-tab"
        :class="{ active: activeGroup === tab.key }"
        @click="activeGroup = tab.key"
      >
        <text class="tab-icon">{{ tab.icon }}</text>
        <text class="tab-label">{{ tab.label }}</text>
        <text class="tab-count">{{ tab.count }}</text>
      </view>
    </view>

    <view class="podium-section" v-if="groupedTopThree.length > 0">
      <view class="podium-card">
        <view class="podium-title">
          <text>🏆 {{ currentGroupLabel }} 排行榜</text>
        </view>
        <view class="podium">
          <view v-if="groupedTopThree[1]" class="podium-item second">
            <view class="podium-avatar">{{ groupedTopThree[1].name.charAt(0) }}</view>
            <text class="podium-rank">2</text>
            <text class="podium-name">{{ groupedTopThree[1].name }}</text>
            <text class="podium-score">{{ groupedTopThree[1].calculatedScore.toFixed(2) }}</text>
          </view>

          <view v-if="groupedTopThree[0]" class="podium-item first">
            <view class="podium-avatar gold">{{ groupedTopThree[0].name.charAt(0) }}</view>
            <text class="podium-rank">🥇</text>
            <text class="podium-name">{{ groupedTopThree[0].name }}</text>
            <text class="podium-score">{{ groupedTopThree[0].calculatedScore.toFixed(2) }}</text>
          </view>

          <view v-if="groupedTopThree[2]" class="podium-item third">
            <view class="podium-avatar bronze">{{ groupedTopThree[2].name.charAt(0) }}</view>
            <text class="podium-rank">3</text>
            <text class="podium-name">{{ groupedTopThree[2].name }}</text>
            <text class="podium-score">{{ groupedTopThree[2].calculatedScore.toFixed(2) }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="scores-section">
      <scroll-view scroll-y class="scores-scroll">
        <view class="section-header">
          <text class="section-title">📋 {{ currentGroupLabel }}{{ compactMode ? '排名' : '评分明细（自动去掉1个最高分和1个最低分）' }}</text>
          <text class="section-count">{{ filteredContestants.length }} 人</text>
        </view>

        <view v-if="filteredContestants.length > 0" :class="compactMode ? 'rank-list' : 'scores-list'">
          <view
            v-for="(item, index) in filteredContestants"
            :key="item.id || index"
            class="score-card"
            :class="{ compact: compactMode }"
          >
            <view class="card-header">
              <view class="rank-badge" :class="getRankClass(index)">
                <text>{{ index + 1 }}</text>
              </view>
              <view class="contestant-info">
                <text class="contestant-name">{{ item.name }}</text>
                <view class="contestant-meta">
                  <text class="meta-group" :class="item.group">{{ item.group === 'junior' ? '小低' : '小高' }}</text>
                  <text class="meta-grade">{{ item.grade }}年级</text>
                  <text class="meta-program">《{{ item.programName }}》</text>
                </view>
              </view>
              <view class="final-score-box">
                <text class="final-score-label">最终得分</text>
                <text class="final-score" :class="{ calculated: item.calculatedScore != null }">
                  {{ item.calculatedScore != null ? item.calculatedScore.toFixed(2) : '--' }}
                </text>
                <text class="score-unit">分</text>
              </view>
            </view>

            <view v-if="!compactMode" class="scores-detail">
              <view class="detail-header">
                <text class="detail-title">各评委打分详情</text>
                <text class="judge-count">({{ item.scores.length }}/{{ totalJudges }} 位评委已提交)</text>
              </view>

              <view v-if="item.scores.length === 0" class="no-scores-hint">
                <text class="hint-text">暂无评分，等待评委打分...</text>
              </view>

              <view v-else class="judges-grid">
                <view
                  v-for="(score, sIndex) in item.scores"
                  :key="sIndex"
                  class="judge-score-item"
                  :class="{
                    removed: score.isRemoved,
                    highest: score.isHighest,
                    lowest: score.isLowest
                  }"
                >
                  <view class="judge-header">
                    <text class="judge-label">{{ score.judgeLabel || ('评委' + (sIndex + 1)) }}</text>
                    <view v-if="score.isRemoved" class="removed-tag">
                      <text>{{ score.isHighest ? '最高' : '最低' }}</text>
                    </view>
                  </view>
                  <text class="judge-total-score">{{ score.totalScore.toFixed(1) }}</text>
                  <view class="dimension-scores">
                    <text class="dim-score" v-for="(dimVal, dimKey) in score.dimensions" :key="dimKey">
                      {{ getDimensionName(dimKey) }}: {{ dimVal }}
                    </text>
                  </view>
                </view>
              </view>

              <view v-if="item.scores.length >= 3" class="calculation-formula">
                <text class="formula-label">计算公式：</text>
                <view class="formula-content">
                  <text
                    v-for="(score, fIndex) in item.scores"
                    :key="'f-' + fIndex"
                    class="formula-number"
                    :class="{ crossed: score.isRemoved }"
                  >
                    {{ score.totalScore.toFixed(1) }}
                  </text>
                  <text class="formula-operator" v-if="!allScoresCalculated(item)">→ 计算中...</text>
                  <template v-else>
                    <text class="formula-operator">÷ {{ item.scores.length - 2 }} =</text>
                    <text class="formula-result">{{ item.calculatedScore.toFixed(2) }}</text>
                  </template>
                </view>
              </view>
              <view v-else-if="item.scores.length > 0 && item.scores.length < 3" class="calculation-formula">
                <text class="formula-note">（评委不足3人，取所有分数平均值）</text>
              </view>
            </view>
          </view>
        </view>

        <view v-else-if="loading" class="loading-state">
          <text>加载中...</text>
        </view>

        <view v-else class="empty-state">
          <text class="empty-icon">📊</text>
          <text class="empty-text">{{ activeGroup === 'all' ? '暂无选手数据' : '该组别暂无选手' }}</text>
        </view>
      </scroll-view>
    </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { competitionApi, contestantApi, scoreApi } from '@/services/api'
import AdminSidebar from '@/components/AdminSidebar.vue'

const competitionId = ref('')
const loading = ref(false)
const refreshing = ref(false)
const competition = ref(null)
const contestants = ref([])
const allScoresMap = ref({})
const totalJudges = ref(5)
const lastUpdateTime = ref('--:--')
const activeGroup = ref('all')
const compactMode = ref(false)

const scoredCount = computed(() =>
  contestants.value.filter(c => c.scores.length > 0).length
)

const totalSubmittedCount = computed(() => {
  return contestants.value.reduce((sum, c) => sum + c.scores.length, 0)
})

const averageScore = computed(() => {
  const withScores = contestants.value.filter(c => c.calculatedScore != null)
  if (withScores.length === 0) return 0
  const sum = withScores.reduce((acc, c) => acc + (c.calculatedScore || 0), 0)
  return sum / withScores.length
})

const groupTabs = computed(() => {
  const allCount = contestants.value.length
  const juniorCount = contestants.value.filter(c => c.group === 'junior').length
  const seniorCount = contestants.value.filter(c => c.group === 'senior').length
  return [
    { key: 'all', icon: '📋', label: '全部', count: allCount },
    { key: 'junior', icon: '🌱', label: '小低组', count: juniorCount },
    { key: 'senior', icon: '🌳', label: '小高组', count: seniorCount }
  ]
})

const currentGroupLabel = computed(() => {
  const map = { all: '全部选手', junior: '小低组', senior: '小高组' }
  return map[activeGroup.value] || '全部'
})

const filteredContestants = computed(() => {
  let list = contestants.value
  if (activeGroup.value !== 'all') {
    list = list.filter(c => c.group === activeGroup.value)
  }
  return list
    .filter(c => c.calculatedScore != null)
    .sort((a, b) => b.calculatedScore - a.calculatedScore)
})

const groupedTopThree = computed(() => filteredContestants.value.slice(0, 3))

const getCompetitionIcon = computed(() => {
  if (!competition.value) return '🏆'
  const icons = { vocal: '🎤', dance: '💃', instrumental: '🎻' }
  return icons[competition.value.type] || '🏆'
})

function getDimensionName(key) {
  const names = {
    dim1: '音准节奏',
    dim2: '音色音质',
    dim3: '情感表达',
    dim4: '舞台表现',
    dim5: '综合素质'
  }
  return names[key] || key
}

function calculateContestantScore(scores) {
  if (!scores || scores.length === 0) return { calculatedScore: null, processedScores: [] }

  const totalScores = scores.map(s => s.totalScore)

  let processedScores = []
  let finalScore = null

  if (totalScores.length <= 2) {
    // 评委≤2人：直接平均
    const avg = totalScores.reduce((a, b) => a + b, 0) / totalScores.length
    finalScore = Math.round(avg * 100) / 100
    processedScores = scores.map(s => ({ ...s, isRemoved: false, isHighest: false, isLowest: false }))
  } else {
    // 去掉最高和最低后平均
    const sorted = [...totalScores].map((val, idx) => ({ value: val, originalIndex: idx }))
      .sort((a, b) => a.value - b.value)

    const minIndex = sorted[0].originalIndex
    const maxIndex = sorted[sorted.length - 1].originalIndex

    const validScores = sorted.slice(1, -1)
    const avg = validScores.reduce((a, b) => a + b.value, 0) / validScores.length
    finalScore = Math.round(avg * 100) / 100

    processedScores = scores.map((s, idx) => ({
      ...s,
      isRemoved: idx === minIndex || idx === maxIndex,
      isHighest: idx === maxIndex,
      isLowest: idx === minIndex
    }))
  }

  return { calculatedScore: finalScore, processedScores }
}

function allScoresCalculated(contestant) {
  return contestant.scores.length >= totalJudges.value
}

function getRankClass(index) {
  if (index === 0) return 'gold'
  if (index === 1) return 'silver'
  if (index === 2) return 'bronze'
  return ''
}

async function loadAllData() {
  if (!competitionId.value) return

  loading.value = true
  try {
    const comp = await competitionApi.getById(competitionId.value, true)
    competition.value = comp
    totalJudges.value = comp?.judgesCount || 5

    const res = await contestantApi.getByCompetition(competitionId.value)
    const contestantList = res.data || []

    await loadScoresForContestants(contestantList)

    lastUpdateTime.value = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch (err) {
    console.error('加载数据失败:', err)
  } finally {
    loading.value = false
  }
}

async function loadScoresForContestants(contestantList) {
  const updatedContestants = []

  for (const contestant of contestantList) {
    const cId = contestant.Id || contestant._id || contestant.id
    let scores = []

    try {
      const scoreRes = await scoreApi.getByContestant(cId)
      scores = scoreRes || []
    } catch (e) {
      console.error('获取选手分数失败:', cId, e)
    }

    const { calculatedScore, processedScores } = calculateContestantScore(scores)

    updatedContestants.push({
      ...contestant,
      id: cId,
      scores: processedScores,
      calculatedScore
    })

    // 避免请求过快
    await new Promise(resolve => setTimeout(resolve, 50))
  }

  contestants.value = updatedContestants
}

async function refreshData() {
  await loadAllData()
}

onMounted(async () => {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage.options || {}
  competitionId.value = options.competitionId || getUrlParam('competitionId') || ''

  if (!competitionId.value) {
    uni.showToast({ title: '缺少比赛ID', icon: 'none' })
    return
  }

  await loadAllData()
})

async function handleRefresh() {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await loadAllData()
    uni.showToast({ title: '数据已更新', icon: 'success' })
  } finally {
    refreshing.value = false
  }
}

function getUrlParam(paramName) {
  const url = window.location.href
  const urlObj = new URL(url)
  return urlObj.searchParams.get(paramName) || ''
}

async function handleExport() {
  if (contestants.value.length === 0) {
    uni.showToast({ title: '暂无数据可导出', icon: 'none' })
    return
  }

  uni.showLoading({ title: '正在生成Excel...' })

  try {
    if (typeof XLSX === 'undefined') {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://cdn.bootcdn.net/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
        script.onload = resolve
        script.onerror = () => reject(new Error('加载Excel库失败'))
        document.head.appendChild(script)
      })
    }

    const groups = [
      { key: 'all', label: '全部选手', data: contestants.value.filter(c => c.calculatedScore != null).sort((a, b) => b.calculatedScore - a.calculatedScore) },
      { key: 'junior', label: '小低组', data: contestants.value.filter(c => c.group === 'junior' && c.calculatedScore != null).sort((a, b) => b.calculatedScore - a.calculatedScore) },
      { key: 'senior', label: '小高组', data: contestants.value.filter(c => c.group === 'senior' && c.calculatedScore != null).sort((a, b) => b.calculatedScore - a.calculatedScore) }
    ]

    const wb = XLSX.utils.book_new()

    for (const group of groups) {
      if (group.data.length === 0) continue

      const headers = ['排名', '姓名', '组别', '年级', '节目名称', '最终得分']
      const rows = group.data.map((c, idx) => [
        idx + 1,
        c.name,
        c.group === 'junior' ? '小低组' : '小高组',
        c.grade + '年级',
        c.programName,
        c.calculatedScore != null ? Number(c.calculatedScore.toFixed(2)) : '--'
      ])

      const wsData = [headers, ...rows]
      const ws = XLSX.utils.aoa_to_sheet(wsData)

      ws['!cols'] = [
        { wch: 6 }, { wch: 12 }, { wch: 10 }, { wch: 8 }, { wch: 24 }, { wch: 12 }
      ]

      XLSX.utils.book_append_sheet(wb, ws, group.label)
    }

    const fileName = `${competition.value?.name || '成绩统计'}_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xlsx`
    XLSX.writeFile(wb, fileName)

    uni.showToast({ title: '导出成功', icon: 'success' })
  } catch (err) {
    console.error('导出失败:', err)
    uni.showToast({ title: '导出失败: ' + (err.message || '未知错误'), icon: 'none' })
  } finally {
    uni.hideLoading()
  }
}

function handleLogout() {
  uni.removeStorageSync('arts_admin_token')
  uni.redirectTo({ url: '/pages/admin/login/login' })
}
</script>

<style scoped>
.scores-layout {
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
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 10rpx 40rpx rgba(37, 99, 235, 0.15);
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.header-actions {
  display: flex;
  gap: 16rpx;
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 10rpx 24rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
  border: none;
  transition: all 0.2s;
}

.refresh-btn:active {
  transform: scale(0.96);
  background: rgba(255, 255, 255, 0.3);
}

.refresh-btn.loading {
  opacity: 0.7;
}

.refresh-btn[disabled] {
  opacity: 0.5;
}

.refresh-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 10rpx 24rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
  border: none;
  transition: all 0.2s;
}

.refresh-btn:active {
  transform: scale(0.96);
  background: rgba(255, 255, 255, 0.3);
}

.refresh-btn.loading {
  opacity: 0.7;
}

.refresh-btn[disabled] {
  opacity: 0.5;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 10rpx 24rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
  border: none;
  transition: all 0.2s;
}

.export-btn:active {
  transform: scale(0.96);
  background: rgba(255, 255, 255, 0.3);
}

.export-btn[disabled] {
  opacity: 0.5;
}

.mode-toggle-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.12);
  color: white;
  padding: 10rpx 24rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  font-weight: 600;
  border: 2rpx solid rgba(255, 255, 255, 0.15);
  transition: all 0.2s;
}

.mode-toggle-btn:active {
  transform: scale(0.96);
}

.mode-toggle-btn.active {
  background: rgba(99, 102, 241, 0.6);
  border-color: #818cf8;
}

.header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 16rpx;
}

.title-section {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.page-title {
  font-size: 40rpx;
  font-weight: 800;
  color: white;
}

.competition-tag {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.15);
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  width: fit-content;
}

.tag-icon {
  font-size: 24rpx;
}

.tag-name {
  font-size: 24rpx;
  color: white;
  font-weight: 500;
}

.stats-summary {
  display: flex;
  align-items: center;
  gap: 16rpx;
  flex-wrap: wrap;
}

.summary-item {
  text-align: center;
}

.summary-value {
  display: block;
  font-size: 36rpx;
  font-weight: 800;
  color: white;
}

.summary-value.success {
  color: #34d399;
}

.summary-value.info {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.8);
}

.summary-label {
  display: block;
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 4rpx;
}

.summary-divider {
  width: 2rpx;
  height: 44rpx;
  background: rgba(255, 255, 255, 0.2);
}

.group-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.group-tab {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 18rpx 28rpx;
  border-radius: 16rpx;
  background: white;
  border: 2rpx solid #e5e7eb;
  cursor: pointer;
  transition: all 0.2s ease;
}

.group-tab:active {
  transform: scale(0.97);
}

.group-tab.active {
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  border-color: #4f46e5;
  color: white;
  box-shadow: 0 4rpx 16rpx rgba(79, 70, 229, 0.3);
}

.tab-icon {
  font-size: 28rpx;
}

.tab-label {
  font-size: 26rpx;
  font-weight: 600;
}

.tab-count {
  font-size: 22rpx;
  padding: 4rpx 12rpx;
  border-radius: 10rpx;
  background: rgba(0, 0, 0, 0.06);
  font-weight: 600;
}

.group-tab.active .tab-count {
  background: rgba(255, 255, 255, 0.25);
  color: white;
}

.podium-section {
  margin-bottom: 20rpx;
}

.podium-card {
  background: white;
  border-radius: 24rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.podium-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 32rpx;
}

.podium {
  display: flex;
  justify-content: center;
  align-items: end;
  gap: 24rpx;
  padding: 0 20rpx;
}

.podium-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.podium-item.first { order: 2; }
.podium-item.second { order: 1; }
.podium-item.third { order: 3; }

.podium-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5, #818cf8);
  color: white;
  font-size: 36rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
}

.podium-avatar.gold {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
  width: 96rpx;
  height: 96rpx;
  font-size: 44rpx;
  box-shadow: 0 8rpx 24rpx rgba(245, 158, 11, 0.4);
}

.podium-avatar.bronze {
  background: linear-gradient(135deg, #d97706, #f59e0b);
}

.podium-rank {
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 8rpx;
}

.podium-item.first .podium-rank {
  font-size: 40rpx;
}

.podium-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8rpx;
  max-width: 140rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.podium-score {
  font-size: 36rpx;
  font-weight: 800;
  color: #4f46e5;
}

.podium-item.first .podium-score {
  font-size: 44rpx;
  color: #f59e0b;
}

.scores-section {
  background: white;
  border-radius: 24rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.scores-scroll {
  height: calc(100vh - 480rpx);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
  flex-wrap: wrap;
  gap: 12rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #111827;
}

.section-count {
  font-size: 24rpx;
  color: #9ca3af;
}

.scores-list {
  padding: 0 8rpx;
}

.rank-list {
  padding: 0 8rpx;
}

.score-card {
  background: #fafafa;
  border-radius: 20rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
  border: 2rpx solid transparent;
  transition: all 0.2s;
}

.score-card.compact {
  margin-bottom: 12rpx;
}

.score-card.compact .card-header {
  padding: 16rpx 24rpx;
}

.score-card.compact .contestant-meta {
  display: none;
}

.score-card:hover {
  border-color: #e0e7ff;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  background: white;
  border-bottom: 2rpx solid #f3f4f6;
}

.rank-badge {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: #f3f4f6;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.rank-badge.gold {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
  box-shadow: 0 4rpx 12rpx rgba(245, 158, 11, 0.3);
}

.rank-badge.silver {
  background: linear-gradient(135deg, #9ca3af, #d1d5db);
}

.rank-badge.bronze {
  background: linear-gradient(135deg, #d97706, #f59e0b);
}

.rank-badge text {
  font-size: 28rpx;
  font-weight: 700;
  color: white;
}

.contestant-info {
  flex: 1;
  min-width: 0;
}

.contestant-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #111827;
  display: block;
  margin-bottom: 6rpx;
}

.contestant-meta {
  display: flex;
  align-items: center;
  gap: 10rpx;
  flex-wrap: wrap;
}

.meta-group {
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  font-size: 20rpx;
  font-weight: 500;
}

.meta-group.junior {
  background: #ecfdf5;
  color: #10b981;
}

.meta-group.senior {
  background: #fef3c7;
  color: #d97706;
}

.meta-grade, .meta-program {
  font-size: 22rpx;
  color: #6b7280;
}

.final-score-box {
  text-align: right;
  min-width: 120rpx;
  flex-shrink: 0;
}

.final-score-label {
  display: block;
  font-size: 20rpx;
  color: #9ca3af;
  margin-bottom: 4rpx;
}

.final-score {
  font-size: 40rpx;
  font-weight: 800;
  color: #d1d5db;
}

.final-score.calculated {
  color: #4f46e5;
}

.score-unit {
  font-size: 22rpx;
  color: #9ca3af;
  margin-left: 2rpx;
}

.scores-detail {
  padding: 20rpx 24rpx;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.detail-title {
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
}

.judge-count {
  font-size: 22rpx;
  color: #9ca3af;
}

.no-scores-hint {
  text-align: center;
  padding: 40rpx;
  color: #9ca3af;
  font-size: 26rpx;
}

.judges-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200rpx, 1fr));
  gap: 12rpx;
}

.judge-score-item {
  background: white;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  padding: 14rpx;
  position: relative;
  transition: all 0.2s;
}

.judge-score-item.removed {
  background: #fef2f2;
  border-color: #fecaca;
  opacity: 0.7;
}

.judge-score-item.removed .judge-total-score {
  text-decoration: line-through;
  color: #dc2626 !important;
}

.judge-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8rpx;
}

.judge-label {
  font-size: 22rpx;
  font-weight: 600;
  color: #374151;
}

.removed-tag {
  background: #ef4444;
  color: white;
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
  font-size: 18rpx;
  font-weight: 600;
}

.judge-total-score {
  font-size: 36rpx;
  font-weight: 800;
  color: #4f46e5;
  display: block;
  text-align: center;
  margin-bottom: 8rpx;
}

.dimension-scores {
  display: flex;
  flex-wrap: wrap;
  gap: 6rpx;
}

.dim-score {
  font-size: 18rpx;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2rpx 8rpx;
  border-radius: 6rpx;
}

.calculation-formula {
  margin-top: 16rpx;
  padding: 16rpx;
  background: #f0fdf4;
  border: 2rpx solid #bbf7d0;
  border-radius: 12rpx;
}

.formula-label {
  font-size: 22rpx;
  font-weight: 600;
  color: #166534;
  display: block;
  margin-bottom: 10rpx;
}

.formula-content {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
}

.formula-number {
  font-size: 26rpx;
  font-weight: 600;
  color: #166534;
  padding: 4rpx 10rpx;
  background: white;
  border-radius: 8rpx;
  border: 2rpx solid #86efac;
}

.formula-number.crossed {
  text-decoration: line-through;
  color: #dc2626;
  border-color: #fecaca;
  background: #fef2f2;
}

.formula-operator {
  font-size: 24rpx;
  font-weight: 600;
  color: #166534;
}

.formula-result {
  font-size: 30rpx;
  font-weight: 800;
  color: #15803d;
  padding: 4rpx 12rpx;
  background: #dcfce7;
  border-radius: 8rpx;
}

.formula-note {
  font-size: 22rpx;
  color: #92400e;
}

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #6b7280;
}
</style>
