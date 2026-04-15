<template>
  <view class="judge-login-container">
    <view class="login-bg">
      <view class="bg-gradient"></view>
      <view class="bg-pattern"></view>
    </view>

    <view class="login-content">
      <view class="login-header">
        <view class="logo-wrapper">
          <text class="logo-icon">🎭</text>
        </view>
        <text class="app-title">艺术节评分系统</text>
        <text class="app-subtitle">评委打分</text>
      </view>

      <view class="login-card">
        <view class="card-header">
          <text class="card-title">欢迎登录</text>
          <text class="card-desc">请输入房间信息开始打分</text>
        </view>

        <view class="form-container">
          <view class="form-item">
            <text class="form-label">房间密码</text>
            <view class="input-wrapper" :class="{ focused: passwordFocused, error: passwordError }">
              <text class="input-icon">🔐</text>
              <input
                v-model="formData.roomPassword"
                type="text"
                password
                maxlength="6"
                placeholder="请输入6位房间密码"
                class="form-input"
                @focus="passwordFocused = true"
                @blur="passwordFocused = false"
                @input="onPasswordInput"
              />
            </view>
            <text v-if="passwordError" class="error-hint">{{ passwordError }}</text>
          </view>

          <view class="form-item">
            <text class="form-label">评委编号</text>
            <view class="judge-selector">
              <view
                v-for="judge in judgeOptions"
                :key="judge.value"
                class="judge-option"
                :class="{ active: formData.judgeNumber === judge.value }"
                @click="selectJudge(judge)"
              >
                <text class="judge-avatar">{{ judge.index }}</text>
                <text class="judge-name">{{ judge.label }}</text>
              </view>
            </view>
          </view>
        </view>

        <button
          class="submit-btn"
          :class="{ loading: loading }"
          :disabled="loading"
          @click="handleLogin"
        >
          <text v-if="loading" class="loading-text">验证中...</text>
          <text v-else>进入打分</text>
          <text v-if="!loading" class="btn-arrow">→</text>
        </button>
      </view>

      <view class="login-footer">
        <text class="footer-text">如有疑问请联系工作人员</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { judgeApi, competitionApi } from '@/services/api'

const loading = ref(false)
const passwordFocused = ref(false)
const passwordError = ref('')
const judgesCount = ref(5)
const competitionInfo = ref(null)

const formData = reactive({
  roomPassword: '',
  judgeNumber: '',
  judgeLabel: ''
})

const judgeOptions = computed(() => {
  const options = []
  for (let i = 1; i <= judgesCount.value; i++) {
    options.push({
      value: `judge_${i}`,
      label: `评委${i}`,
      index: i
    })
  }
  return options
})

let verifyTimer = null
async function onPasswordInput() {
  passwordError.value = ''
  if (verifyTimer) clearTimeout(verifyTimer)
  if (formData.roomPassword.length < 4) {
    judgesCount.value = 5
    competitionInfo.value = null
    return
  }
  verifyTimer = setTimeout(async () => {
    if (formData.roomPassword.length >= 4) {
      await fetchCompetitionByPassword()
    }
  }, 500)
}

async function fetchCompetitionByPassword() {
  try {
    const result = await competitionApi.verifyPassword(formData.roomPassword)
    if (result && result.id) {
      competitionInfo.value = result
      judgesCount.value = result.judgesCount || 5
    } else {
      judgesCount.value = 5
      competitionInfo.value = null
    }
  } catch (err) {
    console.log('查询比赛失败:', err)
  }
}

function selectJudge(judge) {
  formData.judgeNumber = judge.value
  formData.judgeLabel = judge.label
}

async function handleLogin() {
  passwordError.value = ''

  if (!formData.roomPassword) {
    passwordError.value = '请输入房间密码'
    return
  }

  if (!formData.judgeNumber) {
    uni.showToast({ title: '请选择评委编号', icon: 'none' })
    return
  }

  loading.value = true
  try {
    const judgeIndex = parseInt(formData.judgeNumber.split('_')[1])
    const judgeLabel = `评委${judgeIndex}`

    const result = await judgeApi.login(formData.roomPassword, formData.judgeNumber, judgeLabel)
    console.log('登录结果:', result)

    if (result.success || result.id) {
      const storedCompetitionId = result.competitionId || result.Id || result.id
      console.log('存储的competitionId:', storedCompetitionId)
      uni.setStorageSync('judge_session', JSON.stringify({
        competitionId: storedCompetitionId,
        judgeId: formData.judgeNumber,
        judgeLabel: judgeLabel,
        competition: result.competition || result
      }))
      uni.showToast({ title: '验证成功', icon: 'success' })
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/judge/scoring/scoring' })
      }, 500)
    } else {
      passwordError.value = result.message || '房间密码错误或比赛不存在'
    }
  } catch (err) {
    console.error(err)
    passwordError.value = '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.judge-login-container {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background: #0f172a;
}

.login-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.bg-gradient {
  position: absolute;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%);
}

.bg-pattern {
  position: absolute;
  width: 100%;
  height: 100%;
  opacity: 0.1;
  background-image: radial-gradient(circle at 25% 25%, #818cf8 2rpx, transparent 0),
                    radial-gradient(circle at 75% 75%, #818cf8 2rpx, transparent 0);
  background-size: 60rpx 60rpx;
}

.login-content {
  position: relative;
  z-index: 1;
  padding: 80rpx 40rpx 40rpx;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.login-header {
  text-align: center;
  margin-bottom: 60rpx;
}

.logo-wrapper {
  width: 160rpx;
  height: 160rpx;
  margin: 0 auto 32rpx;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.logo-icon {
  font-size: 80rpx;
}

.app-title {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  color: white;
  letter-spacing: 2rpx;
  margin-bottom: 12rpx;
}

.app-subtitle {
  display: block;
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.6);
}

.login-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 32rpx;
  padding: 48rpx 40rpx;
  box-shadow: 0 25rpx 50rpx rgba(0, 0, 0, 0.25);
}

.card-header {
  margin-bottom: 40rpx;
}

.card-title {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 8rpx;
}

.card-desc {
  display: block;
  font-size: 26rpx;
  color: #6b7280;
}

.form-container {
  margin-bottom: 40rpx;
}

.form-item {
  margin-bottom: 32rpx;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-bottom: 16rpx;
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  padding: 0 24rpx;
  height: 96rpx;
  transition: all 0.2s;
}

.input-wrapper.focused {
  border-color: #4f46e5;
  background: white;
  box-shadow: 0 0 0 4rpx rgba(79, 70, 229, 0.1);
}

.input-wrapper.error {
  border-color: #ef4444;
  background: #fef2f2;
}

.input-icon {
  font-size: 32rpx;
  margin-right: 16rpx;
}

.form-input {
  flex: 1;
  height: 100%;
  font-size: 32rpx;
  color: #111827;
  letter-spacing: 4rpx;
}

.placeholder {
  color: #9ca3af;
  letter-spacing: 2rpx;
}

.error-hint {
  display: block;
  font-size: 24rpx;
  color: #ef4444;
  margin-top: 12rpx;
  padding-left: 8rpx;
}

.judge-selector {
  display: flex;
  gap: 16rpx;
  flex-wrap: wrap;
}

.judge-option {
  flex: 1;
  min-width: 100rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 16rpx;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  transition: all 0.2s;
}

.judge-option:active {
  transform: scale(0.96);
}

.judge-option.active {
  border-color: #4f46e5;
  background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
}

.judge-avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  font-size: 28rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;
}

.judge-option.active .judge-avatar {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  box-shadow: 0 4rpx 12rpx rgba(79, 70, 229, 0.4);
}

.judge-name {
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
}

.judge-option.active .judge-name {
  color: #4f46e5;
}

.submit-btn {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  border: none;
  border-radius: 16rpx;
  color: white;
  font-size: 32rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  transition: all 0.2s;
}

.submit-btn:active {
  transform: scale(0.98);
  opacity: 0.9;
}

.submit-btn.loading {
  opacity: 0.7;
}

.submit-btn[disabled] {
  background: #d1d5db;
}

.btn-arrow {
  font-size: 32rpx;
  transition: transform 0.2s;
}

.submit-btn:active .btn-arrow {
  transform: translateX(8rpx);
}

.loading-text {
  opacity: 0.8;
}

.login-footer {
  text-align: center;
  margin-top: 48rpx;
}

.footer-text {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.5);
}

@media (max-width: 400rpx) {
  .judge-selector {
    gap: 12rpx;
  }

  .judge-option {
    min-width: 80rpx;
    padding: 16rpx 12rpx;
  }

  .judge-avatar {
    width: 56rpx;
    height: 56rpx;
    font-size: 24rpx;
  }
}
</style>