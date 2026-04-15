<template>
  <view class="dashboard-container">
    <view class="page-header" :style="{ paddingTop: pageHeaderPadding }">
      <view class="header-content">
        <view class="header-left">
          <text class="header-title">🎭 艺术节评分系统</text>
          <text class="header-subtitle">管理控制台</text>
        </view>
        <view class="header-right">
          <button class="btn btn-danger btn-outline" @click="handleLogout">退出登录</button>
        </view>
      </view>
    </view>

    <view class="stats-overview">
      <view class="stat-card total">
        <text class="stat-icon">📊</text>
        <view class="stat-info">
          <text class="stat-number">{{ competitions.length }}</text>
          <text class="stat-label">总比赛数</text>
        </view>
      </view>
      <view class="stat-card active">
        <text class="stat-icon">▶️</text>
        <view class="stat-info">
          <text class="stat-number">{{ activeCompetitions.length }}</text>
          <text class="stat-label">进行中</text>
        </view>
      </view>
      <view class="stat-card completed">
        <text class="stat-icon">✅</text>
        <view class="stat-info">
          <text class="stat-number">{{ completedCount }}</text>
          <text class="stat-label">已完成</text>
        </view>
      </view>
      <view class="stat-card pending">
        <text class="stat-icon">⏳</text>
        <view class="stat-info">
          <text class="stat-number">{{ pendingCount }}</text>
          <text class="stat-label">未开始</text>
        </view>
      </view>
    </view>

    <view class="competition-list">
      <view
        v-for="comp in competitions"
        :key="comp.id"
        class="competition-card"
        :class="['type-' + comp.type, 'status-' + comp.status]"
      >
        <view class="card-top">
          <view class="type-badge" :class="comp.type">
            <text class="type-icon">{{ getTypeIcon(comp.type) }}</text>
            <text class="type-name">{{ getTypeName(comp.type) }}</text>
          </view>
          <view class="status-tag" :class="comp.status">{{ getStatusText(comp.status) }}</view>
        </view>

        <view class="card-body">
          <text class="competition-name">{{ comp.name || '未命名比赛' }}</text>

          <view class="competition-meta">
            <view class="meta-item">
              <text class="meta-label">评委数量</text>
              <text class="meta-value">{{ comp.judgesCount }} 人</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">房间密码</text>
              <text class="meta-value password">{{ comp.roomPassword }}</text>
              <text class="copy-btn" @click="copyPassword(comp.roomPassword)">📋</text>
            </view>
          </view>

          <view class="progress-section">
            <view class="progress-header">
              <text>比赛进度</text>
              <text class="progress-text">{{ getProgressText(comp) }}</text>
            </view>
            <view class="progress-bar">
              <view class="progress-inner" :style="{ width: getProgressPercent(comp) + '%', background: progressColors[comp.status] }"></view>
            </view>
          </view>
        </view>

        <view class="card-actions">
          <button class="btn btn-primary" @click="goToControl(getCompId(comp))">进入管理</button>
          <button class="btn btn-default" @click="goToContestants(getCompId(comp))">选手</button>
          <button class="btn btn-success" @click="goToScores(getCompId(comp))" :disabled="comp.status === 'pending'">成绩</button>
          <button class="btn btn-danger" @click="confirmDelete(comp)">删除</button>
        </view>
      </view>

      <view class="competition-card create-card" @click="showCreateDialog">
        <view class="create-content">
          <view class="create-icon-wrapper">
            <view class="create-icon-border">
              <view class="create-icon-h"></view>
              <view class="create-icon-v"></view>
            </view>
          </view>
          <text class="create-text">创建新比赛</text>
          <text class="create-subtext">点击添加比赛</text>
        </view>
      </view>
    </view>

    <view v-if="!loading && competitions.length === 0" class="empty-state">
      <text class="empty-text">暂无比赛，点击下方创建新比赛</text>
      <button class="btn btn-primary" @click="showCreateDialog">创建新比赛</button>
    </view>

    <view v-if="showModal" class="modal-overlay" @click="closeModal">
      <view class="modal-container create-modal" @click.stop>
        <view class="create-modal-header">
          <view class="header-decor">
            <view class="deco-circle circle-1"></view>
            <view class="deco-circle circle-2"></view>
          </view>
          <view class="header-content">
            <text class="modal-emoji">🎭</text>
            <text class="modal-title">创建新比赛</text>
            <text class="modal-subtitle">选择比赛类型开始创建</text>
          </view>
        </view>

        <view class="modal-body create-modal-body">
          <view class="form-section">
            <text class="section-label">比赛名称</text>
            <view class="input-wrapper-modern">
              <input
                class="form-input-modern"
                v-model="createForm.name"
                placeholder="例如：第十二届校园艺术节"
                placeholder-class="placeholder"
              />
            </view>
          </view>

          <view class="form-section">
            <text class="section-label">比赛类型</text>
            <view class="type-cards">
              <view
                class="type-card"
                :class="{ active: createForm.type === 'vocal' }"
                @click="selectType('vocal')"
              >
                <view class="type-card-bg"></view>
                <view class="type-card-content">
                  <text class="type-card-icon">🎤</text>
                  <text class="type-card-name">声乐</text>
                  <text class="type-card-desc">歌唱比赛</text>
                </view>
                <view class="type-card-check">
                  <text>✓</text>
                </view>
              </view>
              <view
                class="type-card"
                :class="{ active: createForm.type === 'dance' }"
                @click="selectType('dance')"
              >
                <view class="type-card-bg bg-dance"></view>
                <view class="type-card-content">
                  <text class="type-card-icon">💃</text>
                  <text class="type-card-name">舞蹈</text>
                  <text class="type-card-desc">舞蹈比赛</text>
                </view>
                <view class="type-card-check">
                  <text>✓</text>
                </view>
              </view>
              <view
                class="type-card"
                :class="{ active: createForm.type === 'instrumental' }"
                @click="selectType('instrumental')"
              >
                <view class="type-card-bg bg-instrumental"></view>
                <view class="type-card-content">
                  <text class="type-card-icon">🎻</text>
                  <text class="type-card-name">器乐</text>
                  <text class="type-card-desc">乐器演奏</text>
                </view>
                <view class="type-card-check">
                  <text>✓</text>
                </view>
              </view>
            </view>
          </view>

          <view class="form-section">
            <text class="section-label">评委数量</text>
            <view class="judges-selector">
              <view
                v-for="count in [3, 4, 5, 6, 7]"
                :key="count"
                class="judge-option"
                :class="{ active: createForm.judgesCount === count }"
                @click="createForm.judgesCount = count"
              >
                <text class="judge-num">{{ count }}</text>
              </view>
            </view>
            <text class="judges-hint">已选择 {{ createForm.judgesCount }} 位评委</text>
          </view>

          <view class="form-section">
            <text class="section-label">房间密码</text>
            <view class="password-wrapper">
              <input
                class="password-input-modern"
                v-model="createForm.roomPassword"
                type="number"
                maxlength="6"
                placeholder="输入6位数字密码"
                placeholder-class="placeholder"
              />
              <view class="password-dots">
                <view
                  v-for="i in 6"
                  :key="i"
                  class="dot"
                  :class="{ filled: createForm.roomPassword.length >= i }"
                ></view>
              </view>
            </view>
            <text v-if="passwordError" class="form-error">{{ passwordError }}</text>
          </view>
        </view>

        <view class="create-modal-footer">
          <button class="btn-cancel-modern" @click="closeModal">取消</button>
          <button
            class="btn-create-modern"
            :class="{ disabled: !canSubmit || creating }"
            :disabled="!canSubmit || creating"
            @click="handleCreate"
          >
            <text v-if="creating" class="btn-text">创建中...</text>
            <text v-else class="btn-text">创建比赛</text>
            <text v-if="!creating" class="btn-arrow">→</text>
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { competitionApi, contestantApi } from '@/services/api'
import realtime from '@/services/realtime'

const loading = ref(false)
const creating = ref(false)
const showModal = ref(false)
const passwordError = ref('')
const competitions = ref([])
const competitionProgress = ref({})
const statusBarHeight = ref(0)

// 实时监听
let realtimeListenerId = null

const activeCompetitions = computed(() =>
  competitions.value.filter(c => c.status !== 'completed')
)

const completedCount = computed(() =>
  competitions.value.filter(c => c.status === 'completed').length
)

const pendingCount = computed(() =>
  competitions.value.filter(c => c.status === 'pending').length
)

const pageHeaderPadding = computed(() => {
  return `calc(32rpx + ${statusBarHeight.value}px)`
})

const canSubmit = computed(() => {
  return (
    createForm.value.name.trim() !== '' &&
    createForm.value.type !== '' &&
    /^\d{6}$/.test(createForm.value.roomPassword)
  )
})

const progressColors = {
  pending: '#909399',
  active: '#409eff',
  completed: '#67c23a'
}

const createForm = ref({
  name: '',
  type: '',
  roomPassword: '',
  judgesCount: 5
})

onMounted(() => {
  const systemInfo = uni.getSystemInfoSync()
  statusBarHeight.value = systemInfo.statusBarHeight || 0
  checkAuth()
  fetchCompetitions()

  // 🚀 启动全局监听（监听所有比赛的重要变化）
  startGlobalListener()
})

onUnmounted(() => {
  // ⏹️ 关闭全局监听
  stopGlobalListener()
})

// ✨ 全局监听：当有任何重要事件发生时刷新数据
async function startGlobalListener() {
  console.log('🚀 启动Dashboard全局监听...')
  
  realtimeListenerId = 'dashboard_global_' + Date.now()
  
  try {
    // 监听所有通知（不限制特定比赛）
    // 注意：这里使用一个特殊的空ID来监听所有通知，或者可以监听最近活跃的比赛
    const db = uniCloud.database()
    
    // 监听最近的通知（用于检测任何活动）
    const watcher = db.collection('arts_notification')
      .where({
        timestamp: db.command.gt(Date.now())
      })
      .orderBy('timestamp', 'desc')
      .limit(1)
      .watch({
        onChange: (snapshot) => {
          console.log('🎉 Dashboard收到全局通知:', snapshot)
          
          if (snapshot.type === 'update' && snapshot.docChanges && snapshot.docChanges.length > 0) {
            // 刷新比赛列表和统计数据
            console.log('📊 检测到活动，刷新Dashboard数据')
            fetchCompetitions()
          }
        },
        onError: (err) => {
          console.error('❌ Dashboard监听错误:', err)
        }
      })

    realtimeListenerId = watcher
    
    console.log('✅ Dashboard全局监听已启动（零消耗模式）')
    
  } catch (err) {
    console.error('❌ 启动全局监听失败:', err)
    // Dashboard不是关键页面，监听失败不影响主要功能
  }
}

function stopGlobalListener() {
  if (realtimeListenerId) {
    try {
      realtimeListenerId.close()
    } catch (e) {
      console.warn('关闭监听失败:', e)
    }
    realtimeListenerId = null
    console.log('⏹️ 关闭Dashboard全局监听')
  }
}

function checkAuth() {
  const token = uni.getStorageSync('arts_admin_token')
  if (!token) {
    uni.navigateTo({ url: '/pages/admin/login/login' })
  }
}

async function fetchCompetitions() {
  loading.value = true
  try {
    const res = await competitionApi.getAll()
    console.log('获取到的比赛列表:', res)
    console.log('比赛数据:', res.data)
    competitions.value = res.data || []

    if (competitions.value.length > 0) {
      console.log('第一个比赛的ID字段:', {
        id: competitions.value[0].id,
        _id: competitions.value[0]._id,
        Id: competitions.value[0].Id
      })
      console.log('使用getCompId获取的ID:', getCompId(competitions.value[0]))
    }

    await loadAllProgress()
  } catch (err) {
    console.error('获取比赛列表失败:', err)
    uni.showToast({ title: '获取比赛列表失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

async function loadAllProgress() {
  for (const comp of competitions.value) {
    try {
      const contestants = await contestantApi.getByCompetition(comp.id)
      let scoredCount = 0
      for (const c of contestants) {
        if (c.finalScore != null) {
          scoredCount++
        }
      }
      competitionProgress.value[comp.id] = {
        current: scoredCount,
        total: contestants.length
      }
    } catch {
      competitionProgress.value[comp.id] = { current: 0, total: 0 }
    }
  }
}

function getTypeIcon(type) {
  const icons = { vocal: '🎤', dance: '💃', instrumental: '🎻' }
  return icons[type] || '🏆'
}

function getTypeName(type) {
  const names = { vocal: '声乐', dance: '舞蹈', instrumental: '器乐' }
  return names[type] || type
}

function getStatusText(status) {
  const map = { pending: '未开始', active: '进行中', completed: '已结束' }
  return map[status] || status
}

function getCompId(comp) {
  return comp?.id || comp?._id || comp?.Id || ''
}

function getProgressText(comp) {
  const prog = competitionProgress.value[comp.id]
  if (!prog) return '0/0'
  return `${prog.current}/${prog.total}`
}

function getProgressPercent(comp) {
  const prog = competitionProgress.value[comp.id]
  if (!prog || prog.total === 0) return 0
  return Math.round((prog.current / prog.total) * 100)
}

function copyPassword(password) {
  uni.setClipboardData({
    data: password,
    success: () => {
      uni.showToast({ title: '密码已复制', icon: 'success' })
    }
  })
}

function showCreateDialog() {
  createForm.value = { name: '', type: '', roomPassword: '', judgesCount: 5 }
  passwordError.value = ''
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

function selectType(type) {
  createForm.value.type = type
}

async function handleCreate() {
  if (!canSubmit.value) return
  if (!/^\d{6}$/.test(createForm.value.roomPassword)) {
    passwordError.value = '密码必须为6位数字'
    return
  }
  passwordError.value = ''
  creating.value = true
  try {
    const res = await competitionApi.create({
      name: createForm.value.name,
      type: createForm.value.type,
      roomPassword: createForm.value.roomPassword,
      judgesCount: createForm.value.judgesCount
    })
    if (!res.success) {
      if (res.message && res.message.includes('密码')) {
        passwordError.value = res.message
      } else {
        uni.showToast({ title: res.message || '创建失败', icon: 'none' })
      }
      return
    }
    uni.showToast({ title: '比赛创建成功', icon: 'success' })
    closeModal()
    await fetchCompetitions()
  } catch (err) {
    uni.showToast({ title: '创建失败', icon: 'none' })
  } finally {
    creating.value = false
  }
}

function handleLogout() {
  uni.removeStorageSync('arts_admin_token')
  uni.navigateTo({ url: '/pages/admin/login/login' })
}

function goToControl(id) {
  console.log('跳转到比赛控制，传入的id:', id)
  console.log('id类型:', typeof id)
  if (!id) {
    console.error('❌ id为空！')
    uni.showToast({ title: '比赛ID不存在', icon: 'none' })
    return
  }
  const url = '/pages/admin/competition/index?id=' + id
  console.log('跳转URL:', url)
  uni.navigateTo({ url })
}

function goToContestants(id) {
  uni.navigateTo({ url: '/pages/admin/contestants/contestants?competitionId=' + id })
}

function goToScores(id) {
  uni.navigateTo({ url: '/pages/admin/scores/scores?competitionId=' + id })
}

function confirmDelete(comp) {
  uni.showModal({
    title: '删除比赛',
    content: `确定要删除比赛"${comp.name}"吗？删除后无法恢复！`,
    confirmColor: '#f56c6c',
    success: async (res) => {
      if (res.confirm) {
        try {
          const deleteId = comp._id || comp.Id || comp.id
          console.log('删除ID:', deleteId, 'comp:', JSON.stringify(comp))
          const result = await competitionApi.delete(deleteId)
          console.log('删除结果:', result)
          if (result.success) {
            uni.showToast({ title: '删除成功', icon: 'success' })
            await fetchCompetitions()
          } else {
            uni.showToast({ title: result.message || '删除失败', icon: 'none' })
          }
        } catch (err) {
          console.error('删除错误:', err)
          uni.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    }
  })
}
</script>

<style scoped>
.dashboard-container {
  padding: 24rpx;
  background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%);
  min-height: 100vh;
}

.page-header {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 24rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 10rpx 40rpx rgba(37, 99, 235, 0.15);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  flex-direction: column;
}

.header-title {
  font-size: 40rpx;
  font-weight: 800;
  color: white;
  letter-spacing: 1rpx;
}

.header-subtitle {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 8rpx;
}

.btn {
  padding: 16rpx 32rpx;
  border-radius: 12rpx;
  font-size: 26rpx;
  border: none;
  transition: all 0.2s;
}

.btn:active {
  transform: scale(0.96);
  opacity: 0.9;
}

.btn-danger {
  background: rgba(255, 255, 255, 0.15);
  color: white;
  border: 2rpx solid rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(10px);
}

.btn-outline {
  background: transparent;
  border: 2rpx solid rgba(255, 255, 255, 0.3);
  color: white;
}

.stats-overview {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
  margin-bottom: 28rpx;
}

@media (min-width: 1200rpx) {
  .stats-overview {
    grid-template-columns: repeat(4, 1fr);
  }
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx;
  border-radius: 16rpx;
  min-height: 120rpx;
}

.stat-icon {
  font-size: 56rpx;
}

.stat-number {
  font-size: 48rpx;
  font-weight: 800;
  display: block;
}

.stat-label {
  font-size: 24rpx;
  opacity: 0.8;
  display: block;
  margin-top: 4rpx;
}

.stat-card.total {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 8rpx 24rpx rgba(102, 126, 234, 0.3);
}

.stat-card.active {
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  color: white;
  box-shadow: 0 8rpx 24rpx rgba(16, 185, 129, 0.3);
}

.stat-card.completed {
  background: linear-gradient(135deg, #4f46e5 0%, #818cf8 100%);
  color: white;
  box-shadow: 0 8rpx 24rpx rgba(79, 70, 229, 0.3);
}

.stat-card.pending {
  background: linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%);
  color: white;
  box-shadow: 0 8rpx 24rpx rgba(245, 158, 11, 0.3);
}

.competition-list {
  display: flex;
  flex-wrap: wrap;
  gap: 24rpx;
}

.competition-card {
  width: calc(50% - 12rpx);
  background: white;
  border-radius: 16rpx;
  padding: 30rpx;
  box-sizing: border-box;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 24rpx;
  border-radius: 8rpx;
  font-weight: 600;
  font-size: 24rpx;
}

.type-badge.vocal {
  background-color: #ecf5ff;
  color: #409eff;
}

.type-badge.dance {
  background-color: #fef0f0;
  color: #f56c6c;
}

.type-badge.instrumental {
  background-color: #f0f9eb;
  color: #67c23a;
}

.type-icon {
  font-size: 28rpx;
}

.status-tag {
  padding: 8rpx 20rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
  font-weight: 600;
}

.status-tag.pending {
  background: #909399;
  color: white;
}

.status-tag.active {
  background: #4f46e5;
  color: white;
}

.status-tag.completed {
  background: #67c23a;
  color: white;
}

.competition-name {
  font-size: 32rpx;
  font-weight: 700;
  color: #303133;
  display: block;
  margin-bottom: 20rpx;
}

.competition-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.meta-item {
  display: flex;
  flex-direction: column;
}

.meta-label {
  font-size: 22rpx;
  color: #909399;
}

.meta-value {
  font-size: 26rpx;
  font-weight: 600;
  color: #303133;
  margin-top: 4rpx;
}

.meta-value.password {
  font-family: 'Courier New', monospace;
  letter-spacing: 4rpx;
}

.copy-btn {
  font-size: 28rpx;
  margin-top: 4rpx;
}

.progress-section {
  background-color: #fafafa;
  border-radius: 8rpx;
  padding: 20rpx;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  font-size: 24rpx;
  color: #606266;
  margin-bottom: 12rpx;
}

.progress-text {
  font-weight: 600;
  color: #409eff;
}

.progress-bar {
  height: 16rpx;
  background: #ebeef5;
  border-radius: 8rpx;
  overflow: hidden;
}

.progress-inner {
  height: 100%;
  border-radius: 8rpx;
  transition: width 0.3s;
}

.card-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid #ebeef5;
}

.card-actions .btn {
  flex: 1;
  font-size: 24rpx;
  padding: 20rpx 16rpx;
}

.btn-primary {
  background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
  color: white;
}

.btn-default {
  background: #f5f5f5;
  color: #606266;
}

.btn-success {
  background: linear-gradient(135deg, #67c23a 0%, #5daf34 100%);
  color: white;
}

.btn-danger {
  background: linear-gradient(135deg, #f56c6c 0%, #e64242 100%);
  color: white;
}

.create-card {
  border: 2rpx dashed #c0c4cc;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 320rpx;
  background: linear-gradient(135deg, #fafbfc 0%, #f3f4f6 100%);
  border-radius: 20rpx;
  transition: all 0.3s ease;
}

.create-card:active {
  border-color: #4f46e5;
  background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
}

.create-content {
  text-align: center;
}

.create-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 28rpx;
}

.create-icon-border {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  border: 3rpx dashed #4f46e5;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.3s ease;
}

.create-card:active .create-icon-border {
  border-style: solid;
  background: rgba(79, 70, 229, 0.1);
}

.create-icon-h {
  position: absolute;
  width: 40rpx;
  height: 6rpx;
  background: #4f46e5;
  border-radius: 3rpx;
}

.create-icon-v {
  position: absolute;
  width: 6rpx;
  height: 40rpx;
  background: #4f46e5;
  border-radius: 3rpx;
}

.create-text {
  font-size: 32rpx;
  font-weight: 700;
  color: #374151;
  display: block;
  margin-bottom: 8rpx;
  letter-spacing: 1rpx;
}

.create-subtext {
  font-size: 24rpx;
  color: #9ca3af;
}

.empty-state {
  background: white;
  border-radius: 16rpx;
  padding: 80rpx 40rpx;
  text-align: center;
  margin-top: 24rpx;
}

.empty-state .btn {
  max-width: 320rpx;
  margin: 0 auto;
}

.empty-text {
  display: block;
  font-size: 28rpx;
  color: #606266;
  margin-bottom: 32rpx;
}

@media (max-width: 700rpx) {
  .competition-card {
    width: 100%;
  }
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
  z-index: 999;
  padding: 40rpx;
}

.create-modal {
  background: #fff;
  border-radius: 32rpx;
  width: 100%;
  max-width: 680rpx;
  max-height: 90vh;
  overflow: hidden;
  box-shadow: 0 25rpx 80rpx rgba(0, 0, 0, 0.25);
}

.create-modal-header {
  position: relative;
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4f46e5 100%);
  padding: 48rpx 40rpx;
  overflow: hidden;
}

.header-decor {
  position: absolute;
  top: 0;
  right: 0;
  width: 200rpx;
  height: 200rpx;
}

.deco-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.circle-1 {
  width: 120rpx;
  height: 120rpx;
  top: -40rpx;
  right: -20rpx;
}

.circle-2 {
  width: 80rpx;
  height: 80rpx;
  top: 60rpx;
  right: 60rpx;
}

.header-content {
  position: relative;
  z-index: 1;
  text-align: center;
}

.modal-emoji {
  display: block;
  font-size: 72rpx;
  margin-bottom: 16rpx;
}

.create-modal-header .modal-title {
  display: block;
  font-size: 40rpx;
  font-weight: 800;
  color: white;
  margin-bottom: 8rpx;
}

.modal-subtitle {
  display: block;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.7);
}

.create-modal-body {
  padding: 40rpx;
  max-height: 60vh;
  overflow-y: auto;
}

.form-section {
  margin-bottom: 40rpx;
}

.form-section:last-child {
  margin-bottom: 0;
}

.section-label {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-bottom: 20rpx;
  letter-spacing: 1rpx;
}

.input-wrapper-modern {
  background: #f9fafb;
  border-radius: 16rpx;
  border: 2rpx solid #e5e7eb;
  transition: all 0.3s;
}

.input-wrapper-modern:focus-within {
  border-color: #4f46e5;
  background: #fff;
  box-shadow: 0 0 0 4rpx rgba(79, 70, 229, 0.1);
}

.form-input-modern {
  width: 100%;
  height: 96rpx;
  padding: 0 28rpx;
  font-size: 30rpx;
  color: #111827;
  background: transparent;
}

.type-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20rpx;
}

.type-card {
  position: relative;
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx 20rpx;
  text-align: center;
  border: 2rpx solid #e5e7eb;
  transition: all 0.3s ease;
  overflow: hidden;
}

.type-card:active {
  transform: scale(0.97);
}

.type-card.active {
  border-color: #4f46e5;
  box-shadow: 0 8rpx 30rpx rgba(79, 70, 229, 0.2);
}

.type-card-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 100rpx;
  background: linear-gradient(135deg, #eef2ff 0%, #c7d2fe 100%);
  border-radius: 18rpx 18rpx 0 0;
}

.bg-dance {
  background: linear-gradient(135deg, #fdf2f8 0%, #fbcfe8 100%);
}

.bg-instrumental {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
}

.type-card-content {
  position: relative;
  z-index: 1;
}

.type-card-icon {
  display: block;
  font-size: 56rpx;
  margin-bottom: 12rpx;
}

.type-card-name {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #111827;
  margin-bottom: 4rpx;
}

.type-card-desc {
  display: block;
  font-size: 22rpx;
  color: #6b7280;
}

.type-card-check {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  width: 40rpx;
  height: 40rpx;
  background: #4f46e5;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: scale(0);
  transition: all 0.3s ease;
}

.type-card.active .type-card-check {
  opacity: 1;
  transform: scale(1);
}

.type-card-check text {
  color: white;
  font-size: 22rpx;
  font-weight: bold;
}

.judges-selector {
  display: flex;
  gap: 16rpx;
}

.judge-option {
  flex: 1;
  height: 100rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f9fafb;
  border-radius: 16rpx;
  border: 2rpx solid #e5e7eb;
  transition: all 0.3s ease;
}

.judge-option:active {
  transform: scale(0.95);
}

.judge-option.active {
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  border-color: #4f46e5;
}

.judge-num {
  font-size: 36rpx;
  font-weight: 700;
  color: #374151;
  transition: color 0.3s;
}

.judge-option.active .judge-num {
  color: white;
}

.judges-hint {
  display: block;
  font-size: 24rpx;
  color: #9ca3af;
  text-align: center;
  margin-top: 16rpx;
}

.password-wrapper {
  position: relative;
}

.password-input-modern {
  width: 100%;
  height: 100rpx;
  padding: 0 28rpx;
  padding-right: 200rpx;
  font-size: 32rpx;
  color: #111827;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 16rpx;
  letter-spacing: 8rpx;
  transition: all 0.3s;
}

.password-input-modern:focus {
  border-color: #4f46e5;
  background: #fff;
  box-shadow: 0 0 0 4rpx rgba(79, 70, 229, 0.1);
}

.password-dots {
  position: absolute;
  right: 28rpx;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  gap: 12rpx;
}

.dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background: #e5e7eb;
  transition: all 0.2s;
}

.dot.filled {
  background: #4f46e5;
}

.create-modal-footer {
  display: flex;
  gap: 20rpx;
  padding: 32rpx 40rpx;
  background: #f9fafb;
  border-top: 1rpx solid #f3f4f6;
}

.btn-cancel-modern {
  flex: 1;
  height: 96rpx;
  background: #fff;
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: #6b7280;
  transition: all 0.2s;
}

.btn-cancel-modern:active {
  transform: scale(0.98);
  background: #f3f4f6;
}

.btn-create-modern {
  flex: 2;
  height: 96rpx;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  border: none;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  box-shadow: 0 8rpx 24rpx rgba(79, 70, 229, 0.4);
  transition: all 0.2s;
}

.btn-create-modern:active {
  transform: scale(0.98);
}

.btn-create-modern.disabled {
  background: #d1d5db;
  box-shadow: none;
}

.btn-text {
  font-size: 30rpx;
  font-weight: 600;
  color: white;
}

.btn-arrow {
  font-size: 32rpx;
  color: white;
  transition: transform 0.2s;
}

.btn-create-modern:active .btn-arrow {
  transform: translateX(8rpx);
}

@media (max-width: 600rpx) {
  .type-cards {
    grid-template-columns: repeat(3, 1fr);
    gap: 12rpx;
  }

  .type-card {
    padding: 24rpx 12rpx;
  }

  .type-card-icon {
    font-size: 44rpx;
  }

  .type-card-name {
    font-size: 26rpx;
  }

  .type-card-desc {
    display: none;
  }

  .judges-selector {
    gap: 10rpx;
  }

  .judge-option {
    height: 80rpx;
  }

  .judge-num {
    font-size: 30rpx;
  }

  .password-input-modern {
    padding-right: 160rpx;
    font-size: 28rpx;
  }

  .dot {
    width: 16rpx;
    height: 16rpx;
  }
}
</style>
