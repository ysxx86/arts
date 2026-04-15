<template>
  <view class="index-container">
    <view class="hero-section">
      <view class="hero-bg">
        <view class="bg-gradient"></view>
        <view class="bg-shapes">
          <view class="shape shape-1"></view>
          <view class="shape shape-2"></view>
          <view class="shape shape-3"></view>
        </view>
      </view>

      <view class="hero-content" :style="{ paddingTop: 'calc(80rpx + ' + statusBarHeight + 'px)' }">
        <view class="logo-icon">🎭</view>
        <text class="logo-title">艺术节评分系统</text>
        <text class="logo-subtitle">专业 · 公正 · 高效</text>
      </view>
    </view>

    <view class="entry-section">
      <view class="entry-card admin" @click="goToAdmin">
        <view class="card-icon">🎛️</view>
        <view class="card-content">
          <text class="card-title">管理端</text>
          <text class="card-desc">比赛管理、选手录入、成绩统计</text>
        </view>
        <text class="card-arrow">→</text>
      </view>

      <view class="entry-card judge" @click="goToJudge">
        <view class="card-icon">👨‍⚖️</view>
        <view class="card-content">
          <text class="card-title">评委端</text>
          <text class="card-desc">快速打分、实时提交、便捷操作</text>
        </view>
        <text class="card-arrow">→</text>
      </view>
    </view>

    <view class="features-section">
      <view class="feature-title">系统特点</view>
      <view class="features-grid">
        <view class="feature-item">
          <text class="feature-icon">⚡</text>
          <text class="feature-name">实时评分</text>
          <text class="feature-desc">多评委同步打分</text>
        </view>
        <view class="feature-item">
          <text class="feature-icon">🎯</text>
          <text class="feature-name">智能统分</text>
          <text class="feature-desc">自动计算去极平均</text>
        </view>
        <view class="feature-item">
          <text class="feature-icon">📊</text>
          <text class="feature-name">数据可视化</text>
          <text class="feature-desc">图表展示成绩排名</text>
        </view>
        <view class="feature-item">
          <text class="feature-icon">📱</text>
          <text class="feature-name">移动端适配</text>
          <text class="feature-desc">支持手机平板操作</text>
        </view>
      </view>
    </view>

    <view class="footer-section">
      <text class="footer-text">© 2024 艺术节评分系统</text>
      <text class="footer-version">v2.0</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const statusBarHeight = ref(0)

onMounted(() => {
  const systemInfo = uni.getSystemInfoSync()
  statusBarHeight.value = systemInfo.statusBarHeight || 0
})

function goToAdmin() {
  uni.navigateTo({ url: '/pages/admin/login/login' })
}

function goToJudge() {
  uni.navigateTo({ url: '/pages/judge/login/login' })
}
</script>

<style scoped>
.index-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%);
}

.hero-section {
  position: relative;
  padding-bottom: 60rpx;
}

.hero-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 0 0 48rpx 48rpx;
  overflow: hidden;
}

.bg-gradient {
  position: absolute;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4f46e5 100%);
}

.bg-shapes {
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.shape {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
}

.shape-1 {
  width: 300rpx;
  height: 300rpx;
  top: -100rpx;
  right: -50rpx;
}

.shape-2 {
  width: 200rpx;
  height: 200rpx;
  top: 40%;
  left: -80rpx;
}

.shape-3 {
  width: 150rpx;
  height: 150rpx;
  bottom: 20%;
  right: 15%;
}

.hero-content {
  position: relative;
  z-index: 1;
  text-align: center;
}

.logo-icon {
  width: 120rpx;
  height: 120rpx;
  margin: 0 auto 28rpx;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64rpx;
  backdrop-filter: blur(10px);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 16rpx 32rpx rgba(0, 0, 0, 0.15);
}

.logo-title {
  display: block;
  font-size: 44rpx;
  font-weight: 800;
  color: white;
  letter-spacing: 3rpx;
  margin-bottom: 16rpx;
}

.logo-subtitle {
  display: block;
  font-size: 30rpx;
  color: rgba(255, 255, 255, 0.85);
  letter-spacing: 12rpx;
  margin-top: 12rpx;
}

.entry-section {
  padding: 0 32rpx;
  margin-top: -24rpx;
  position: relative;
  z-index: 2;
}

.entry-card {
  display: flex;
  align-items: center;
  background: white;
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 10rpx 40rpx rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
}

.entry-card:active {
  transform: scale(0.98);
}

.entry-card.admin {
  border-left: 6rpx solid #4f46e5;
}

.entry-card.judge {
  border-left: 6rpx solid #10b981;
}

.card-icon {
  width: 96rpx;
  height: 96rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48rpx;
  margin-right: 24rpx;
  flex-shrink: 0;
}

.entry-card.admin .card-icon {
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
}

.entry-card.judge .card-icon {
  background: linear-gradient(135deg, #ecfdf5, #d1fae5);
}

.card-content {
  flex: 1;
}

.card-title {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 8rpx;
}

.card-desc {
  display: block;
  font-size: 24rpx;
  color: #6b7280;
}

.card-arrow {
  font-size: 36rpx;
  color: #9ca3af;
  transition: transform 0.2s;
}

.entry-card:active .card-arrow {
  transform: translateX(8rpx);
}

.features-section {
  padding: 48rpx 32rpx 32rpx;
}

.feature-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 24rpx;
  text-align: center;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
}

.feature-item {
  background: white;
  border-radius: 20rpx;
  padding: 28rpx 20rpx;
  text-align: center;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.feature-icon {
  display: block;
  font-size: 48rpx;
  margin-bottom: 16rpx;
}

.feature-name {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  margin-bottom: 8rpx;
}

.feature-desc {
  display: block;
  font-size: 22rpx;
  color: #9ca3af;
}

.footer-section {
  text-align: center;
  padding: 48rpx 32rpx;
}

.footer-text {
  display: block;
  font-size: 24rpx;
  color: #9ca3af;
  margin-bottom: 8rpx;
}

.footer-version {
  display: block;
  font-size: 22rpx;
  color: #d1d5db;
}
</style>