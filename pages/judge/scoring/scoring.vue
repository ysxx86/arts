<template>
  <view class="scoring-container">
    <view v-if="!isOnline" class="network-banner">
      <text class="banner-icon">📡</text>
      <text>网络连接中断，请检查网络</text>
    </view>

    <scroll-view scroll-y class="main-scroll" :style="{ paddingTop: 'calc(24rpx + ' + statusBarHeight + 'px)' }">
      <view class="content-wrapper">
        <view v-if="currentContestant" class="contestant-card" :class="{ 'reminder-pulse': hasReminder && !isSubmitted }">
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

        <view class="total-score-input-section">
          <text class="section-label">请为选手打分</text>
          <view class="score-input-wrapper">
            <slider
              class="total-score-slider"
              :value="calculatedTotalScore"
              :min="0"
              :max="100"
              :step="0.1"
              :disabled="isSubmitted"
              :active-color="getScoreColor(calculatedTotalScore / 10)"
              background-color="#e5e7eb"
              block-size="32"
              @change="(e) => { calculatedTotalScore = e.detail.value }"
            />
            <view class="score-display">
              <text class="score-value" :style="{ color: getScoreColor(calculatedTotalScore / 10) }">{{ calculatedTotalScore.toFixed(1) }}</text>
              <text class="score-unit">分</text>
            </view>
          </view>
          <view class="score-hints">
            <text class="hint-item">0-59: 不合格</text>
            <text class="hint-item">60-79: 良好</text>
            <text class="hint-item">80-89: 优秀</text>
            <text class="hint-item">90-100: 杰出</text>
          </view>
        </view>

      </view>
    </scroll-view>

    <view class="total-section">
      <view class="total-score-card">
        <view class="total-label">
          <text>当前总分</text>
        </view>
        <view class="total-value-wrapper">
          <text class="total-value" :class="{ highlight: calculatedTotalScore >= 80 }">
            {{ calculatedTotalScore.toFixed(1) }}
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
          <text class="badge-score">{{ calculatedTotalScore.toFixed(1) }} 分</text>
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

          <view class="confirm-score-display">
            <text class="confirm-score-value" :style="{ color: getScoreColor(calculatedTotalScore / 10) }">
              {{ calculatedTotalScore.toFixed(1) }}
            </text>
            <text class="confirm-score-unit">分</text>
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
import { ref, computed, onMounted } from 'vue'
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
const hasReminder = ref(false)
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

let calculatedTotalScore = ref(80.0)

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

function resetScoreForm() {
  calculatedTotalScore.value = 80.0
  isSubmitted.value = false
  submittedAt.value = null
  hasReminder.value = false
}

async function checkExistingScore() {
  if (!currentContestant.value || !judgeId.value) return

  try {
    const contestantId = getContestantId(currentContestant.value)
    console.log('检查已存在评分，选手ID:', contestantId)
    const scores = await scoreApi.getByContestant(contestantId)
    const existingScore = scores.find(s => s.judgeId === judgeId.value)

    if (existingScore && existingScore.status === 'submitted') {
      calculatedTotalScore.value = existingScore.totalScore || 80.0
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
      总分: calculatedTotalScore.value
    })

    const result = await scoreApi.submit({
      competitionId: competitionId.value,
      contestantId: contestantId,
      judgeId: judgeId.value,
      judgeLabel: judgeLabel.value,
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

.total-score-input-section {
  margin-top: 20rpx;
  background: white;
  border-radius: 20rpx;
  padding: 32rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.section-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 24rpx;
  display: block;
}

.score-input-wrapper {
  position: relative;
  padding: 20rpx 0;
}

.total-score-slider {
  width: 100%;
  height: 80rpx;
}

.score-display {
  text-align: center;
  margin-top: 24rpx;
}

.score-value {
  font-size: 80rpx;
  font-weight: 800;
  line-height: 1;
}

.score-unit {
  font-size: 32rpx;
  color: #9ca3af;
  margin-left: 8rpx;
}

.score-hints {
  display: flex;
  justify-content: space-between;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #e5e7eb;
}

.hint-item {
  font-size: 22rpx;
  color: #6b7280;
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

.confirm-score-display {
  text-align: center;
  padding: 20rpx 0;
}

.confirm-score-value {
  font-size: 72rpx;
  font-weight: 800;
  line-height: 1;
}

.confirm-score-unit {
  font-size: 32rpx;
  color: #9ca3af;
  margin-left: 8rpx;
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

.reminder-pulse {
  animation: redBreathing 1.5s infinite !important;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important;
  box-shadow: 0 0 60rpx rgba(239, 68, 68, 0.6) !important;
}

@keyframes redBreathing {
  0% {
    box-shadow: 0 0 20rpx rgba(239, 68, 68, 0.4);
  }
  50% {
    box-shadow: 0 0 60rpx rgba(239, 68, 68, 0.8);
    transform: scale(1.02);
  }
  100% {
    box-shadow: 0 0 20rpx rgba(239, 68, 68, 0.4);
  }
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

  :deep(.uni-slider-thumb) {
    width: 32rpx !important;
    height: 32rpx !important;
  }
}
</style>