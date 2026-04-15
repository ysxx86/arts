<template>
  <view class="login-container">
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
        <text class="app-subtitle">管理后台</text>
      </view>

      <view class="login-card">
        <view class="card-header">
          <text class="card-title">管理员登录</text>
          <text class="card-desc">请输入管理员密码</text>
        </view>

        <view class="form-container">
          <view class="form-item">
            <text class="form-label">管理员密码</text>
            <view class="input-wrapper" :class="{ focused: passwordFocused, error: passwordError }">
              <text class="input-icon">🔐</text>
              <input
                v-model="formData.password"
                type="password"
                maxlength="20"
                placeholder="请输入管理员密码"
                class="form-input"
                @focus="passwordFocused = true"
                @blur="passwordFocused = false"
                @input="passwordError = ''"
              />
            </view>
            <text v-if="passwordError" class="error-hint">{{ passwordError }}</text>
          </view>
        </view>

        <button
          class="submit-btn"
          :class="{ loading: loading }"
          :disabled="loading"
          @click="handleLogin"
        >
          <text v-if="loading" class="loading-text">验证中...</text>
          <text v-else>登 录</text>
          <text v-if="!loading" class="btn-arrow">→</text>
        </button>
      </view>

      <view class="login-footer">
        <text class="footer-text">艺术节评分系统 v2.0</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { adminApi } from '@/services/api'

const loading = ref(false)
const passwordFocused = ref(false)
const passwordError = ref('')

const formData = reactive({
  password: ''
})

async function handleLogin() {
  passwordError.value = ''

  if (!formData.password) {
    passwordError.value = '请输入管理员密码'
    return
  }

  loading.value = true
  try {
    const result = await adminApi.login(formData.password)

    if (result.success) {
      uni.setStorageSync('arts_admin_token', result.token)
      uni.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        uni.redirectTo({ url: '/pages/admin/dashboard/dashboard' })
      }, 500)
    } else {
      passwordError.value = '密码错误，请重试'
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
.login-container {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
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
  opacity: 0.08;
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
  box-shadow: 0 20rpx 40rpx rgba(0, 0, 0, 0.2);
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
  background: rgba(255, 255, 255, 0.97);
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
}

.placeholder {
  color: #9ca3af;
}

.error-hint {
  display: block;
  font-size: 24rpx;
  color: #ef4444;
  margin-top: 12rpx;
  padding-left: 8rpx;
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
  box-shadow: 0 8rpx 24rpx rgba(79, 70, 229, 0.4);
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
  box-shadow: none;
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
</style>