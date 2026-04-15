<template>
  <view class="scoring-container">
    <view v-if="!isOnline" class="network-banner">
      <text class="banner-icon">📡</text>
      <text>网络连接中断，请检查网络</text>
    </view>

    <scroll-view scroll-y class="main-scroll" :style="{ paddingTop: 'calc(24rpx + ' + statusBarHeight + 'px)' }">
      <view class="content-wrapper">
        <view v-if="currentContestant" class="contestant-card">
          <view class="contestant-header">
            <view class="order-badge" :class="currentContestant.group">
              <text class="order-num">第 {{ currentContestant.orderNumber }} 位</text>
            </view>
            <view class="type-indicator">
              <text class="type-icon">{{ competitionTypeIcon }}</text>
              <text class="type-text">{{ competitionTypeName }}</text>
            </view>
          </view>

          <view class="contestant-info">
            <text class="contestant-name">{{ currentContestant.name }}</text>
            <text class="contestant-program">{{ currentContestant.programName }}</text>
            <view class="contestant-meta">
              <view class="meta-tag" :class="currentContestant.group">
                {{ currentContestant.group === 'junior' ? '小低组' : '小高组' }}
              </view>
              <text class="meta-text">{{ currentContestant.grade }}年级</text>
            </view>
          </view>
        </view>

        <view v-else class="contestant-card empty">
          <text class="empty-icon">🎯</text>
          <text class="empty-text">等待选手信息...</text>
        </view>

        <view v-if="competitionInfo" class="judges-status-bar">
          <text class="status-label">其他评委</text>
          <view class="status-dots">
            <view
              v-for="i in totalJudges - 1"
              :key="i"
              class="status-dot"
              :class="{ submitted: i <= otherJudgesSubmitted }"
            ></view>
          </view>
          <text class="status-count">{{ otherJudgesSubmitted }}/{{ totalJudges - 1 }}</text>
          <text class="status-text">已提交</text>
        </view>

        <view v-if="dimensions.length > 0" class="dimensions-list">
          <view
            v-for="(dim, index) in dimensions"
            :key="index"
            class="dimension-card"
          >
            <view class="dimension-header">
              <view class="dimension-info">
                <text class="dimension-name">{{ dim.name }}</text>
                <text class="dimension-desc">{{ dim.description }}</text>
              </view>
              <view class="dimension-right">
                <text class="dimension-weight">{{ (dim.weight * 100).toFixed(0) }}%</text>
                <text class="dimension-score" :style="{ color: getScoreColor(scoreForm['dim' + (index + 1)]) }">
                  {{ scoreForm['dim' + (index + 1)].toFixed(1) }}
                </text>
              </view>
            </view>

            <view class="dimension-slider">
              <view class="slider-wrapper">
                <slider
                  class="score-slider"
                  :value="scoreForm['dim' + (index + 1)]"
                  :min="0"
                  :max="10"
                  :step="0.1"
                  :disabled="isSubmitted"
                  :active-color="getScoreColor(scoreForm['dim' + (index + 1)])"
                  background-color="#e5e7eb"
                  block-size="22"
                  @change="(e) => handleSliderChange(index, e.detail.value)"
                />
              </view>
            </view>
          </view>
        </view>

        <view v-else class="loading-state">
          <text>加载评分标准中...</text>
        </view>
      </view>
    </scroll-view>

    <view class="total-section">
      <view class="total-score-card">
        <view class="total-label">
          <text>当前总分</text>
          <text class="formula-hint">Σ(维度分 × 权重)</text>
        </view>
        <view class="total-value-wrapper">
          <text class="total-value" :class="{ highlight: calculatedTotalScore >= 8 }">
            {{ calculatedTotalScore.toFixed(2) }}
          </text>
          <text class="total-unit">分</text>
        </view>
      </view>

      <button
        v-if="!isSubmitted"
        class="submit-btn"
        :class="{ loading: submitting }"
        :disabled="submitting"
        @click="showSubmitConfirm"
      >
        <text v-if="submitting" class="btn-text">提交中...</text>
        <text v-else class="btn-text">提交打分</text>
        <text v-if="!submitting" class="btn-icon">✓</text>
      </button>

      <view v-else class="submitted-badge" :class="{ 'just-submitted': justSubmitted }">
        <text class="badge-icon">✓</text>
        <view class="badge-content">
          <text class="badge-score">{{ calculatedTotalScore.toFixed(2) }} 分</text>
          <text class="badge-text">已提交</text>
        </view>
      </view>

      <button class="sync-btn" :disabled="syncing" @click="loadNextContestant">
        <text>{{ syncing ? '同步中...' : '🔄 同步当前选手' }}</text>
      </button>
    </view>

    <view v-if="showModal" class="modal-overlay" @click="closeModal">
      <view class="modal-container" @click.stop>
        <view class="modal-header">
          <text class="modal-title">📋 确认提交</text>
          <text class="modal-close" @click="closeModal">✕</text>
        </view>

        <view class="modal-body">
          <view class="confirm-contestant">
            <text class="confirm-name">{{ currentContestant?.name }}</text>
            <text class="confirm-program">{{ currentContestant?.programName }}</text>
          </view>

          <view class="score-breakdown">
            <view
              v-for="(dim, index) in dimensions"
              :key="index"
              class="breakdown-item"
            >
              <text class="breakdown-name">{{ dim.name }}</text>
              <view class="breakdown-score">
                <text class="breakdown-value">{{ scoreForm['dim' + (index + 1)].toFixed(1) }}</text>
                <text class="breakdown-weight">×{{ (dim.weight * 100).toFixed(0) }}%</text>
              </view>
            </view>
            <view class="breakdown-divider"></view>
            <view class="breakdown-total">
              <text class="total-label-text">加权总分</text>
              <text class="total-value-text">{{ calculatedTotalScore.toFixed(2) }} 分</text>
            </view>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn btn-cancel" @click="closeModal">取消</button>
          <button class="btn btn-confirm" @click="handleSubmitScore">确认提交</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { contestantApi, scoreApi, competitionApi } from '@/services/api'
import { getContestantId } from '@/services/id-helper'

const loading = ref(false)
const submitting = ref(false)
const syncing = ref(false)
const isSubmitted = ref(false)
const submittedAt = ref(null)
const isOnline = ref(true)
const showModal = ref(false)
const justSubmitted = ref(false)
const statusBarHeight = uni.getSystemInfoSync().statusBarHeight || 0

const competitionInfo = ref(null)
const currentContestant = ref(null)
const contestants = ref([])

const totalJudges = computed(() => competitionInfo.value?.judgesCount || 5)
const otherJudgesSubmitted = ref(0)

const session = uni.getStorageSync('judge_session')
const judgeSession = session ? JSON.parse(session) : null
const competitionId = computed(() => judgeSession?.competitionId || '')
const judgeId = computed(() => judgeSession?.judgeId || '')
const judgeLabel = computed(() => judgeSession?.judgeLabel || '')

const competitionTypeName = computed(() => {
  if (!competitionInfo.value) return ''
  const names = { vocal: '声乐比赛', dance: '舞蹈比赛', instrumental: '器乐比赛' }
  return names[competitionInfo.value.type] || ''
})

const competitionTypeIcon = computed(() => {
  if (!competitionInfo.value) return '🏆'
  const icons = { vocal: '🎤', dance: '💃', instrumental: '🎻' }
  return icons[competitionInfo.value.type] || '🏆'
})

const dimensions = computed(() => {
  if (!competitionInfo.value) return []
  const type = competitionInfo.value.type
  const configs = {
    vocal: [
      { name: '音准节奏', weight: 0.25, description: '音高准确性、节奏稳定性' },
      { name: '音色音质', weight: 0.20, description: '声音纯净度、音色美感' },
      { name: '情感表达', weight: 0.25, description: '歌曲情感理解与表达' },
      { name: '舞台表现', weight: 0.15, description: '舞台形象、台风表现力' },
      { name: '综合素质', weight: 0.15, description: '曲目难度、完整性' }
    ],
    dance: [
      { name: '动作技巧', weight: 0.30, description: '技术难度和完成质量' },
      { name: '表现力', weight: 0.25, description: '情感表达、感染力' },
      { name: '编排创意', weight: 0.20, description: '创新性、完整性' },
      { name: '节奏配合', weight: 0.15, description: '动作与音乐协调' },
      { name: '服装造型', weight: 0.10, description: '整体视觉效果' }
    ],
    instrumental: [
      { name: '演奏技巧', weight: 0.30, description: '熟练度、准确性' },
      { name: '音乐表现', weight: 0.25, description: '情感表达、艺术诠释' },
      { name: '音色控制', weight: 0.20, description: '音色变化和控制' },
      { name: '节奏韵律', weight: 0.15, description: '节奏准确性' },
      { name: '舞台风范', weight: 0.10, description: '专业素养' }
    ]
  }
  return configs[type] || []
})

const scoreForm = reactive({
  dim1: 7.5,
  dim2: 7.5,
  dim3: 7.5,
  dim4: 7.5,
  dim5: 7.5
})

const calculatedTotalScore = computed(() => {
  if (dimensions.value.length === 0) return 0
  let total = 0
  dimensions.value.forEach((dim, index) => {
    const key = 'dim' + (index + 1)
    total += (scoreForm[key] || 0) * dim.weight
  })
  return Number(total.toFixed(2))
})

function getScoreColor(score) {
  if (score >= 9) return '#10b981'
  if (score >= 7) return '#4f46e5'
  if (score >= 5) return '#f59e0b'
  return '#6b7280'
}

onMounted(async () => {
  if (!judgeId.value || !competitionId.value) {
    uni.navigateTo({ url: '/pages/judge/login/login' })
    return
  }

  await initData()
})

async function loadNextContestant() {
  if (syncing.value) return
  syncing.value = true
  try {
    const comp = await competitionApi.getById(competitionId.value, true)
    
    if (!comp) {
      uni.showToast({ title: '获取比赛信息失败', icon: 'none' })
      return
    }
    
    const newContestantId = comp.currentContestantId || ''
    
    if (!newContestantId) {
      uni.showToast({ title: '比赛尚未开始', icon: 'none' })
      return
    }
    
    if (comp.status !== 'active') {
      uni.showToast({ title: '比赛未在进行中', icon: 'none' })
      return
    }
    
    const res = await contestantApi.getByCompetition(competitionId.value)
    const allContestants = res.data || []
    const target = allContestants.find(c =>
      c.Id === newContestantId || c._id === newContestantId || c.id === newContestantId
    )
    
    if (!target) {
      uni.showToast({ title: '未找到该选手', icon: 'none' })
      return
    }
    
    resetScoreForm()
    currentContestant.value = target
    contestants.value = allContestants
    await checkExistingScore()
    await updateOtherJudgesStatus()
    
    uni.showToast({ title: `已切换至：${target.name}`, icon: 'none', duration: 1500 })
  } catch (err) {
    console.error('❌ 同步失败:', err)
    uni.showToast({ title: '同步失败，请重试', icon: 'none' })
  } finally {
    syncing.value = false
  }
}

async function initData() {
  loading.value = true
  try {
    console.log('competitionId:', competitionId.value)
    if (!competitionId.value) {
      uni.showToast({ title: '比赛ID为空，请重新登录', icon: 'none' })
      uni.navigateTo({ url: '/pages/judge/login/login' })
      return
    }
    
    const competition = await competitionApi.getById(competitionId.value)
    console.log('competition:', competition)
    console.log('competition.currentContestantId:', competition?.currentContestantId)
    console.log('competition.status:', competition?.status)
    if (!competition) {
      uni.showToast({ title: '加载比赛信息失败', icon: 'none' })
      uni.navigateTo({ url: '/pages/judge/login/login' })
      return
    }

    competitionInfo.value = competition

    const res = await contestantApi.getByCompetition(competitionId.value)
    contestants.value = res.data || []
    console.log('contestants count:', contestants.value.length)

    if (competition.currentContestantId) {
      console.log('找到 currentContestantId:', competition.currentContestantId)
      const current = contestants.value.find(c => c.Id === competition.currentContestantId || c._id === competition.currentContestantId || c.id === competition.currentContestantId)
      if (current) {
        console.log('找到当前选手:', current.name)
        currentContestant.value = current
      } else {
        console.log('未找到匹配的选手')
      }
    } else {
      console.log('competition.currentContestantId 为空，比赛可能还未开始')
    }

    await checkExistingScore()
    await updateOtherJudgesStatus()
  } catch (err) {
    console.error(err)
    uni.showToast({ title: '初始化失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function hasUnsavedChanges() {
  return (
    scoreForm.dim1 !== 7.5 ||
    scoreForm.dim2 !== 7.5 ||
    scoreForm.dim3 !== 7.5 ||
    scoreForm.dim4 !== 7.5 ||
    scoreForm.dim5 !== 7.5
  )
}

function resetScoreForm() {
  scoreForm.dim1 = 7.5
  scoreForm.dim2 = 7.5
  scoreForm.dim3 = 7.5
  scoreForm.dim4 = 7.5
  scoreForm.dim5 = 7.5
  isSubmitted.value = false
  submittedAt.value = null
}

function handleSliderChange(index, value) {
  const key = 'dim' + (index + 1)
  scoreForm[key] = value
}

async function checkExistingScore() {
  if (!currentContestant.value || !judgeId.value) return

  try {
    const contestantId = getContestantId(currentContestant.value)
    console.log('检查已存在评分，选手ID:', contestantId)
    const scores = await scoreApi.getByContestant(contestantId)
    const existingScore = scores.find(s => s.judgeId === judgeId.value)

    if (existingScore && existingScore.status === 'submitted') {
      const dims = existingScore.dimensions || {}
      scoreForm.dim1 = dims.dim1 || 7.5
      scoreForm.dim2 = dims.dim2 || 7.5
      scoreForm.dim3 = dims.dim3 || 7.5
      scoreForm.dim4 = dims.dim4 || 7.5
      scoreForm.dim5 = dims.dim5 || 7.5
      isSubmitted.value = true
      submittedAt.value = existingScore.submittedAt ? new Date(existingScore.submittedAt) : null
    }
  } catch (err) {
    console.error('检查已提交分数失败:', err)
  }
}

async function updateOtherJudgesStatus() {
  if (!currentContestant.value) return

  try {
    const contestantId = getContestantId(currentContestant.value)
    const result = await scoreApi.check(contestantId)
    const scores = result.data || []
    otherJudgesSubmitted.value = scores.filter(s => s.judgeId !== judgeId.value && s.status === 'submitted').length
  } catch (err) {
    console.error('获取其他评委状态失败:', err)
  }
}

function showSubmitConfirm() {
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function handleSubmitScore() {
  submitting.value = true
  try {
    const contestantId = getContestantId(currentContestant.value)
    console.log('📤 提交评分:', {
      比赛ID: competitionId.value,
      选手ID: contestantId,
      评委ID: judgeId.value,
      分数: { ...scoreForm },
      总分: calculatedTotalScore.value
    })

    const result = await scoreApi.submit({
      competitionId: competitionId.value,
      contestantId: contestantId,
      judgeId: judgeId.value,
      judgeLabel: judgeLabel.value,
      dimensions: { ...scoreForm },
      totalScore: calculatedTotalScore.value
    })

    console.log('📥 提交结果:', result)

    if (!result.success) {
      uni.showToast({ title: result.message || '提交失败', icon: 'none' })
      return
    }

    isSubmitted.value = true
    submittedAt.value = new Date()
    justSubmitted.value = true
    closeModal()
    uni.showToast({ title: '✅ 提交成功！', icon: 'success' })
    await updateOtherJudgesStatus()
    setTimeout(() => {
      justSubmitted.value = false
    }, 1000)
  } catch (err) {
    uni.showToast({ title: '提交失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.scoring-container {
  min-height: 100vh;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
}

.network-banner {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 80rpx;
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  font-size: 26rpx;
  font-weight: 500;
  z-index: 1000;
}

.banner-icon {
  font-size: 28rpx;
}

.main-scroll {
  flex: 1;
  width: 100%;
}

.content-wrapper {
  padding: 24rpx;
  padding-bottom: 200rpx;
}

.contestant-card {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 20rpx;
  padding: 28rpx;
  color: white;
}

.contestant-card.empty {
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200rpx;
  padding: 48rpx;
}

.empty-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #6b7280;
}

.contestant-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.order-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  backdrop-filter: blur(10px);
}

.order-badge.junior {
  background: rgba(16, 185, 129, 0.3);
}

.order-badge.senior {
  background: rgba(245, 158, 11, 0.3);
}

.order-num {
  font-size: 24rpx;
  font-weight: 600;
}

.type-indicator {
  display: flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.15);
  padding: 8rpx 16rpx;
  border-radius: 16rpx;
}

.type-icon {
  font-size: 24rpx;
}

.type-text {
  font-size: 22rpx;
  opacity: 0.9;
}

.contestant-info {
  text-align: center;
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
  display: block;
  opacity: 0.9;
  margin-bottom: 20rpx;
}

.contestant-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
}

.meta-tag {
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
  font-weight: 500;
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

.judges-status-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-top: 20rpx;
  padding: 20rpx;
  background: white;
  border-radius: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.status-label {
  font-size: 24rpx;
  color: #6b7280;
}

.status-dots {
  display: flex;
  gap: 8rpx;
}

.status-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background: #e5e7eb;
  transition: all 0.3s;
}

.status-dot.submitted {
  background: linear-gradient(135deg, #10b981, #34d399);
}

.status-count {
  font-size: 26rpx;
  font-weight: 700;
  color: #4f46e5;
}

.status-text {
  font-size: 24rpx;
  color: #6b7280;
}

.dimensions-list {
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.dimension-card {
  padding: 20rpx;
  border-bottom: 1rpx solid #f3f4f6;
}

.dimension-card:last-child {
  border-bottom: none;
}

.dimension-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.dimension-info {
  flex: 1;
  min-width: 0;
}

.dimension-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  display: block;
  margin-bottom: 4rpx;
}

.dimension-desc {
  font-size: 22rpx;
  color: #9ca3af;
  display: block;
}

.dimension-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  width: 100rpx;
}

.dimension-weight {
  font-size: 22rpx;
  color: #6b7280;
  background: #f3f4f6;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  margin-bottom: 8rpx;
}

.dimension-score {
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1;
}

.dimension-slider {
  padding: 0;
  display: flex;
  align-items: center;
}

.slider-wrapper {
  width: calc(100% - 100rpx);
  padding-right: 24rpx;
  box-sizing: border-box;
}

.score-slider {
  width: 100%;
  height: 72rpx;
  margin: 0;
  padding: 0;
}

:deep(.uni-slider) {
  margin: 0 !important;
  padding: 0 !important;
}

:deep(.uni-slider-track) {
  height: 8rpx !important;
  border-radius: 4rpx !important;
}

:deep(.uni-slider-thumb) {
  width: 36rpx !important;
  height: 36rpx !important;
  margin-top: -14rpx !important;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.15);
}

.loading-state {
  text-align: center;
  padding: 60rpx;
  color: #9ca3af;
  font-size: 28rpx;
}

.total-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  padding: 24rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.08);
  z-index: 100;
}

.total-score-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.total-label {
  display: flex;
  flex-direction: column;
}

.total-label text:first-child {
  font-size: 28rpx;
  font-weight: 600;
  color: #374151;
}

.formula-hint {
  font-size: 22rpx;
  color: #9ca3af;
  margin-top: 4rpx;
}

.total-value-wrapper {
  display: flex;
  align-items: baseline;
}

.total-value {
  font-size: 56rpx;
  font-weight: 800;
  color: #4f46e5;
  transition: all 0.3s;
}

.total-value.highlight {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.total-unit {
  font-size: 28rpx;
  color: #6b7280;
  margin-left: 8rpx;
}

.submit-btn {
  width: 100%;
  height: 100rpx;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  border: none;
  border-radius: 20rpx;
  color: white;
  font-size: 34rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  transition: all 0.2s;
  margin-bottom: 16rpx;
}

.submit-btn:active {
  transform: scale(0.98);
}

.submit-btn.loading {
  opacity: 0.7;
}

.submit-btn[disabled] {
  background: #d1d5db;
}

.btn-icon {
  font-size: 32rpx;
}

.submitted-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  padding: 24rpx;
  background: linear-gradient(135deg, #ecfdf5, #d1fae5);
  border-radius: 20rpx;
  transition: all 0.3s ease;
  margin-bottom: 16rpx;
}

.just-submitted {
  animation: successPulse 0.6s ease;
}

@keyframes successPulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); background: linear-gradient(135deg, #10b981, #34d399); }
  100% { transform: scale(1); }
}

.just-submitted .badge-icon {
  animation: iconBounce 0.5s ease;
}

@keyframes iconBounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.just-submitted .badge-score {
  animation: scoreHighlight 0.6s ease;
}

@keyframes scoreHighlight {
  0%, 100% { color: #059669; }
  50% { color: #10b981; text-shadow: 0 0 20rpx rgba(16, 185, 129, 0.5); }
}

.badge-icon {
  width: 64rpx;
  height: 64rpx;
  background: linear-gradient(135deg, #10b981, #34d399);
  border-radius: 50%;
  color: white;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge-content {
  display: flex;
  flex-direction: column;
}

.badge-score {
  font-size: 36rpx;
  font-weight: 800;
  color: #059669;
}

.badge-text {
  font-size: 24rpx;
  color: #6b7280;
  margin-top: 4rpx;
}

.sync-btn {
  width: 100%;
  height: 88rpx;
  background: white;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  color: #4f46e5;
  font-size: 30rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  transition: all 0.2s;
}

.sync-btn:active {
  background: #f5f3ff;
  border-color: #c4b5fd;
}

.sync-btn[disabled] {
  opacity: 0.5;
  background: #f9fafb;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 40rpx;
}

.modal-container {
  background: white;
  border-radius: 24rpx;
  width: 100%;
  max-width: 560rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx 40rpx;
  border-bottom: 1rpx solid #f3f4f6;
}

.modal-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #111827;
}

.modal-close {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  color: #9ca3af;
  background: #f3f4f6;
  border-radius: 50%;
}

.modal-body {
  padding: 32rpx 40rpx;
}

.confirm-contestant {
  text-align: center;
  margin-bottom: 32rpx;
  padding-bottom: 32rpx;
  border-bottom: 1rpx solid #f3f4f6;
}

.confirm-name {
  font-size: 36rpx;
  font-weight: 800;
  color: #111827;
  display: block;
  margin-bottom: 8rpx;
}

.confirm-program {
  font-size: 26rpx;
  color: #6b7280;
}

.score-breakdown {
  background: #f9fafb;
  border-radius: 16rpx;
  padding: 24rpx;
}

.breakdown-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 0;
}

.breakdown-item:not(:last-child) {
  border-bottom: 1rpx dashed #e5e7eb;
}

.breakdown-name {
  font-size: 26rpx;
  color: #374151;
}

.breakdown-score {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.breakdown-value {
  font-size: 28rpx;
  font-weight: 700;
  color: #4f46e5;
}

.breakdown-weight {
  font-size: 22rpx;
  color: #9ca3af;
}

.breakdown-divider {
  height: 2rpx;
  background: #e5e7eb;
  margin: 16rpx 0;
}

.breakdown-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8rpx;
}

.total-label-text {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
}

.total-value-text {
  font-size: 36rpx;
  font-weight: 800;
  color: #4f46e5;
}

.modal-footer {
  display: flex;
  gap: 20rpx;
  padding: 24rpx 40rpx;
  background: #f9fafb;
}

.modal-footer .btn {
  flex: 1;
  height: 88rpx;
  line-height: 88rpx;
  font-size: 28rpx;
  border-radius: 16rpx;
  border: none;
}

.btn-cancel {
  background: #ffffff;
  color: #6b7280;
  border: 2rpx solid #e5e7eb;
}

.btn-confirm {
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  color: white;
  font-weight: 600;
}

@media (max-width: 400rpx) {
  .content-wrapper {
    padding: 16rpx;
    padding-bottom: 200rpx;
  }

  .contestant-card,
  .judges-status-bar {
    padding: 20rpx;
  }

  .dimension-card {
    padding: 16rpx;
  }

  .dimension-name {
    font-size: 26rpx;
  }

  .dimension-score {
    font-size: 40rpx;
  }

  .dimension-right {
    width: 80rpx;
  }

  .slider-wrapper {
    width: calc(100% - 80rpx);
    padding-right: 20rpx;
  }

  :deep(.uni-slider-thumb) {
    width: 32rpx !important;
    height: 32rpx !important;
  }
}
</style>