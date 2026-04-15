<template>
  <view class="admin-sidebar" :class="{ collapsed: isCollapsed }">
    <view class="sidebar-header">
      <view class="logo-area">
        <text class="logo-icon">🎭</text>
        <text v-if="!isCollapsed" class="logo-text">管理后台</text>
      </view>
      <view class="collapse-btn" @click="toggleCollapse">
        <text>{{ isCollapsed ? '»' : '«' }}</text>
      </view>
    </view>

    <scroll-view scroll-y class="sidebar-nav">
      <view
        v-for="item in navItems"
        :key="item.key"
        class="nav-item"
        :class="{ active: currentKey === item.key }"
        @click="handleNav(item)"
      >
        <view class="nav-icon">
          <text>{{ item.icon }}</text>
        </view>
        <text v-if="!isCollapsed" class="nav-label">{{ item.label }}</text>
      </view>
    </scroll-view>

    <view class="sidebar-footer">
      <view class="nav-item logout-item" @click="handleLogout">
        <view class="nav-icon">
          <text>🚪</text>
        </view>
        <text v-if="!isCollapsed" class="nav-label">退出登录</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  competitionId: { type: String, default: '' },
  currentKey: { type: String, default: 'dashboard' }
})

const emit = defineEmits(['navigate', 'logout'])
const isCollapsed = ref(false)

const navItems = computed(() => {
  const baseItems = [
    { key: 'dashboard', icon: '📊', label: '控制台', url: '/pages/admin/dashboard/dashboard' }
  ]
  if (props.competitionId) {
    baseItems.push(
      { key: 'competition', icon: '🎯', label: '比赛控制', url: `/pages/admin/competition/index?id=${props.competitionId}` },
      { key: 'contestants', icon: '👥', label: '选手管理', url: `/pages/admin/contestants/contestants?competitionId=${props.competitionId}` },
      { key: 'scores', icon: '📋', label: '成绩统计', url: `/pages/admin/scores/scores?competitionId=${props.competitionId}` }
    )
  }
  return baseItems
})

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}

function handleNav(item) {
  if (item.key === props.currentKey) return
  emit('navigate', item)
  uni.redirectTo({ url: item.url })
}

function handleLogout() {
  emit('logout')
}
</script>

<style scoped>
.admin-sidebar {
  width: 240rpx;
  min-width: 240rpx;
  height: 100vh;
  background: linear-gradient(180deg, #1e1b4b 0%, #312e81 100%);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width 0.3s ease;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 100;
  box-shadow: 4rpx 0 24rpx rgba(0, 0, 0, 0.15);
}

.admin-sidebar.collapsed {
  width: 100rpx;
  min-width: 100rpx;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 20rpx;
  border-bottom: 2rpx solid rgba(255, 255, 255, 0.1);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 12rpx;
  overflow: hidden;
}

.logo-icon {
  font-size: 40rpx;
  flex-shrink: 0;
}

.logo-text {
  font-size: 26rpx;
  font-weight: 700;
  color: white;
  white-space: nowrap;
}

.collapse-btn {
  width: 44rpx;
  height: 44rpx;
  border-radius: 10rpx;
  background: rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24rpx;
  flex-shrink: 0;
  transition: background 0.2s;
}

.collapse-btn:active {
  background: rgba(255, 255, 255, 0.25);
}

.sidebar-nav {
  flex: 1;
  padding: 16rpx 12rpx;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 22rpx 18rpx;
  border-radius: 14rpx;
  margin-bottom: 8rpx;
  cursor: pointer;
  transition: all 0.2s ease;
  color: rgba(255, 255, 255, 0.65);
}

.nav-item:active {
  transform: scale(0.97);
}

.nav-item.active {
  background: rgba(99, 102, 241, 0.35);
  color: white;
  box-shadow: inset 0 0 0 2rpx rgba(129, 140, 248, 0.5);
}

.nav-icon {
  width: 44rpx;
  height: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav-icon text {
  font-size: 32rpx;
}

.nav-label {
  font-size: 26rpx;
  font-weight: 500;
  white-space: nowrap;
}

.sidebar-footer {
  padding: 16rpx 12rpx;
  border-top: 2rpx solid rgba(255, 255, 255, 0.1);
}

.logout-item {
  color: rgba(251, 146, 60, 0.85);
}

.logout-item:active {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

@media (max-width: 800rpx) {
  .admin-sidebar {
    width: 100rpx;
    min-width: 100rpx;
  }

  .admin-sidebar.collapsed {
    width: 100rpx;
  }

  .logo-text,
  .nav-label {
    display: none;
  }

  .collapse-btn {
    display: none;
  }

  .nav-item {
    justify-content: center;
    padding: 22rpx;
  }
}
</style>
