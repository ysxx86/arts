<template>
  <view class="contestants-layout">
    <AdminSidebar :competitionId="competitionId" currentKey="contestants" @logout="handleLogout" />
    <view class="main-wrapper">
    <view class="page-header">
      <view class="header-top">
        <view class="header-actions">
          <button class="btn btn-outline" @click="downloadTemplate">
            <text class="btn-icon">📄</text>
            <text>模板</text>
          </button>
          <button class="btn btn-outline" @click="chooseFile">
            <text class="btn-icon">📥</text>
            <text>导入</text>
          </button>
        </view>
      </view>

      <view class="header-info">
        <view class="title-section">
          <text class="page-title">👥 选手管理</text>
          <view v-if="currentCompetition" class="competition-tag">
            <text class="tag-icon">{{ getCompetitionIcon }}</text>
            <text class="tag-name">{{ currentCompetition.name }}</text>
          </view>
        </view>
        <view class="stats-row">
          <view class="stat-item">
            <text class="stat-value">{{ contestants.length }}</text>
            <text class="stat-label">总人数</text>
          </view>
          <view class="stat-divider"></view>
          <view class="stat-item">
            <text class="stat-value success">{{ scoredCount }}</text>
            <text class="stat-label">已评分</text>
          </view>
        </view>
      </view>
    </view>

    <view class="toolbar">
      <view class="search-wrapper">
        <text class="search-icon">🔍</text>
        <input
          class="search-input"
          v-model="searchText"
          placeholder="搜索姓名、节目..."
          placeholder-class="placeholder"
        />
        <text v-if="searchText" class="clear-btn" @click="searchText = ''">✕</text>
      </view>
      <button class="btn btn-primary" @click="openAddModal">
        <text class="btn-icon">+</text>
        <text>添加选手</text>
      </button>
    </view>

    <view class="list-section">
      <scroll-view 
        scroll-y 
        class="contestants-scroll"
        @scrolltolower="loadMoreContestants"
      >
        <view v-if="filteredContestants.length > 0" class="contestants-list">
          <view
            v-for="(item, index) in filteredContestants"
            :key="item.Id || item._id || item.id || index"
            class="contestant-item"
            :class="{ completed: item.finalScore != null }"
          >
            <view class="item-order" :class="{ done: item.finalScore != null }">
              {{ String(item.orderNumber || '-').padStart(2, '0') }}
            </view>

            <view class="item-content">
              <view class="item-main">
                <text class="item-name">{{ item.name }}</text>
                <view class="item-program">{{ item.programName }}</view>
              </view>
              <view class="item-meta">
                <view class="meta-badge" :class="item.group">
                  {{ item.group === 'junior' ? '小低' : '小高' }}
                </view>
                <text class="meta-text">{{ item.grade }}年级</text>
              </view>
            </view>

            <view class="item-score">
              <text v-if="item.finalScore != null" class="score-value">
                {{ item.finalScore.toFixed(2) }}
              </text>
              <text v-else class="score-pending">待评分</text>
            </view>

            <view class="item-actions">
              <view class="action-btn" @click="handleEdit(item)">
                <text>✏️</text>
              </view>
              <view class="action-btn danger" @click="handleDelete(item.Id || item._id || item.id)">
                <text>🗑️</text>
              </view>
            </view>
          </view>
        </view>

        <view v-if="loadingMore" class="loading-more">
          <text>加载中...</text>
        </view>

        <view v-if="noMore && filteredContestants.length > 0" class="no-more">
          <text>已加载全部</text>
        </view>

        <view v-else-if="loading" class="loading-state">
          <text>加载中...</text>
        </view>

        <view v-else-if="filteredContestants.length === 0" class="empty-state">
          <text class="empty-icon">📋</text>
          <text class="empty-text">{{ searchText ? '没有找到匹配的选手' : '暂无选手数据' }}</text>
          <button v-if="!searchText" class="btn btn-primary" @click="openAddModal">
            添加第一位选手
          </button>
        </view>
      </scroll-view>
    </view>

    <view v-if="showModal" class="modal-overlay" @click="closeModal">
      <view class="modal-container" @click.stop>
        <view class="modal-header">
          <text class="modal-title">{{ editingId ? '✏️ 编辑选手' : '➕ 添加选手' }}</text>
          <text class="modal-close" @click="closeModal">✕</text>
        </view>

        <view class="modal-body">
          <view class="form-item">
            <text class="form-label">姓名</text>
            <view class="input-wrapper" :class="{ focused: formFocus.name, error: formError.name }">
              <input
                v-model="formData.name"
                placeholder="请输入选手姓名"
                class="form-input"
                @focus="formFocus.name = true"
                @blur="formFocus.name = false"
              />
            </view>
            <text v-if="formError.name" class="form-error">{{ formError.name }}</text>
          </view>

          <view class="form-item">
            <text class="form-label">节目名称</text>
            <view class="input-wrapper" :class="{ focused: formFocus.programName, error: formError.programName }">
              <input
                v-model="formData.programName"
                placeholder="请输入节目名称"
                class="form-input"
                @focus="formFocus.programName = true"
                @blur="formFocus.programName = false"
              />
            </view>
            <text v-if="formError.programName" class="form-error">{{ formError.programName }}</text>
          </view>

          <view class="form-row">
            <view class="form-item half">
              <text class="form-label">年级</text>
              <view class="stepper-wrapper">
                <view class="stepper-btn" @click="decreaseGrade">-</view>
                <text class="stepper-value">{{ formData.grade }}年级</text>
                <view class="stepper-btn" @click="increaseGrade">+</view>
              </view>
            </view>

            <view class="form-item half">
              <text class="form-label">参赛组别</text>
              <view class="group-selector">
                <view
                  class="group-option"
                  :class="{ active: formData.group === 'junior' }"
                  @click="formData.group = 'junior'"
                >
                  小低组
                </view>
                <view
                  class="group-option"
                  :class="{ active: formData.group === 'senior' }"
                  @click="formData.group = 'senior'"
                >
                  小高组
                </view>
              </view>
            </view>
          </view>

          <view class="form-item">
            <text class="form-label">出场序号</text>
            <view class="stepper-wrapper wide">
              <view class="stepper-btn" @click="decreaseOrder">-</view>
              <text class="stepper-value">{{ formData.orderNumber }}</text>
              <view class="stepper-btn" @click="increaseOrder">+</view>
            </view>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn btn-cancel" @click="closeModal">取消</button>
          <button class="btn btn-confirm" :disabled="saving" @click="handleSubmit">
            <text v-if="saving">保存中...</text>
            <text v-else>{{ editingId ? '保存修改' : '确认添加' }}</text>
          </button>
        </view>
      </view>
    </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { contestantApi, competitionApi } from '@/services/api'
import realtime from '@/services/realtime'
import AdminSidebar from '@/components/AdminSidebar.vue'

const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const editingId = ref(null)
const searchText = ref('')
const allCompetitions = ref([])
const selectedCompetitionId = ref('')
const contestants = ref([])

const pageSize = 20
const currentPage = ref(1)
const loadingMore = ref(false)
const noMore = ref(false)

// 实时监听
let realtimeListenerId = null

const formFocus = ref({ name: false, programName: false })
const formError = ref({ name: '', programName: '' })

const formData = ref({
  name: '',
  grade: 1,
  programName: '',
  programType: '',
  orderNumber: 1,
  school: '',
  group: 'junior'
})

const competitionId = computed(() => selectedCompetitionId.value || '')

const currentCompetition = computed(() => {
  if (!competitionId.value) return null
  return allCompetitions.value.find(c => (c.Id || c._id || c.id) === competitionId.value) || null
})

const getCompetitionIcon = computed(() => {
  if (!currentCompetition.value) return '🏆'
  const icons = { vocal: '🎤', dance: '💃', instrumental: '🎻' }
  return icons[currentCompetition.value.type] || '🏆'
})

const scoredCount = computed(() =>
  contestants.value.filter(c => c.finalScore !== null && c.finalScore !== undefined).length
)

const filteredContestants = computed(() => {
  if (!searchText.value) return contestants.value
  const keyword = searchText.value.toLowerCase()
  return contestants.value.filter(c =>
    (c.name && c.name.toLowerCase().includes(keyword)) ||
    (c.programName && c.programName.toLowerCase().includes(keyword)) ||
    (c.school && c.school.toLowerCase().includes(keyword))
  )
})

onMounted(async () => {
  checkAuth()
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage.options || {}

  if (options.competitionId) {
    selectedCompetitionId.value = options.competitionId
    await loadContestants()
  } else {
    await loadCompetitions()
  }

  // 🚀 启动实时监听（监听分数提交和选手变化）
  if (selectedCompetitionId.value) {
    startRealtimeListener()
  }
})

onUnmounted(() => {
  // ⏹️ 关闭实时监听
  stopRealtimeListener()
})

// ✨ 实时监听：当有新分数或选手变化时自动刷新
async function startRealtimeListener() {
  console.log('🚀 启动选手列表页面实时监听...')
  
  realtimeListenerId = 'admin_contestants_' + Date.now()
  
  try {
    await realtime.watchNotifications(
      selectedCompetitionId.value,
      async (notifications) => {
        console.log('🎉 选手列表收到实时通知:', notifications)
        
        // 刷新选手列表（更新最终成绩等）
        await loadContestants()
      },
      realtimeListenerId
    )
    
    console.log('✅ 选手列表页面实时监听已启动（零消耗模式）')
    
  } catch (err) {
    console.error('❌ 启动实时监听失败:', err)
  }
}

function stopRealtimeListener() {
  if (realtimeListenerId) {
    console.log('⏹️ 关闭选手列表页面实时监听:', realtimeListenerId)
    realtime.close(realtimeListenerId)
    realtimeListenerId = null
  }
}

function checkAuth() {
  const token = uni.getStorageSync('arts_admin_token')
  if (!token) {
    uni.navigateTo({ url: '/pages/admin/login/login' })
  }
}

async function loadCompetitions() {
  loading.value = true
  try {
    const res = await competitionApi.getAll()
    allCompetitions.value = res.data || []
    if (!selectedCompetitionId.value && allCompetitions.value.length > 0) {
      const firstComp = allCompetitions.value[0]
      selectedCompetitionId.value = firstComp.Id || firstComp._id || firstComp.id
    }
    if (selectedCompetitionId.value) {
      await loadContestants()
    }
  } finally {
    loading.value = false
  }
}

async function loadContestants() {
  if (!selectedCompetitionId.value) return
  loading.value = true
  currentPage.value = 1
  noMore.value = false
  try {
    const res = await contestantApi.getByCompetition(selectedCompetitionId.value)
    const allData = res.data || []
    contestants.value = allData.slice(0, pageSize)
    if (allData.length <= pageSize) {
      noMore.value = true
    }
  } catch {
    uni.showToast({ title: '加载选手失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

async function loadMoreContestants() {
  if (loadingMore.value || noMore.value || !selectedCompetitionId.value) return
  
  loadingMore.value = true
  try {
    const res = await contestantApi.getByCompetition(selectedCompetitionId.value)
    const allData = res.data || []
    const nextPage = currentPage.value + 1
    const start = currentPage.value * pageSize
    const end = start + pageSize
    const moreData = allData.slice(start, end)
    
    if (moreData.length > 0) {
      contestants.value = [...contestants.value, ...moreData]
      currentPage.value = nextPage
    }
    
    if (end >= allData.length) {
      noMore.value = true
    }
  } catch {
    uni.showToast({ title: '加载更多失败', icon: 'none' })
  } finally {
    loadingMore.value = false
  }
}

function handleLogout() {
  uni.removeStorageSync('arts_admin_token')
  uni.redirectTo({ url: '/pages/admin/login/login' })
}

function openAddModal() {
  if (!selectedCompetitionId.value) {
    uni.showToast({ title: '请先选择一个比赛', icon: 'none' })
    return
  }
  editingId.value = null
  formData.value = {
    name: '',
    grade: 1,
    programName: '',
    programType: '',
    orderNumber: contestants.value.length + 1,
    school: '',
    group: 'junior'
  }
  formError.value = { name: '', programName: '' }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

function handleEdit(item) {
  editingId.value = item.id
  formData.value = {
    name: item.name,
    grade: item.grade,
    programName: item.programName,
    programType: item.programType || '',
    orderNumber: item.orderNumber || 1,
    school: item.school || '',
    group: item.group || 'junior'
  }
  formError.value = { name: '', programName: '' }
  showModal.value = true
}

function increaseGrade() {
  if (formData.value.grade < 6) {
    formData.value.grade++
    formData.value.group = formData.value.grade <= 3 ? 'junior' : 'senior'
  }
}

function decreaseGrade() {
  if (formData.value.grade > 1) {
    formData.value.grade--
    formData.value.group = formData.value.grade <= 3 ? 'junior' : 'senior'
  }
}

function increaseOrder() {
  formData.value.orderNumber++
}

function decreaseOrder() {
  if (formData.value.orderNumber > 1) {
    formData.value.orderNumber--
  }
}

function validateForm() {
  formError.value = { name: '', programName: '' }
  let valid = true

  if (!formData.value.name.trim()) {
    formError.value.name = '请输入选手姓名'
    valid = false
  }
  if (!formData.value.programName.trim()) {
    formError.value.programName = '请输入节目名称'
    valid = false
  }
  return valid
}

async function handleSubmit() {
  if (!validateForm()) return

  saving.value = true
  try {
    const data = {
      ...formData.value,
      competitionId: selectedCompetitionId.value
    }
    if (editingId.value) {
      await contestantApi.update(editingId.value, data)
      uni.showToast({ title: '选手信息已更新', icon: 'success' })
    } else {
      await contestantApi.create(data)
      uni.showToast({ title: '选手添加成功', icon: 'success' })
    }
    closeModal()
    await loadContestants()
  } catch {
    uni.showToast({ title: '操作失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}

async function handleDelete(id) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除该选手吗？此操作不可恢复！',
    success: async (res) => {
      if (res.confirm) {
        try {
          await contestantApi.delete(id)
          uni.showToast({ title: '选手已删除', icon: 'success' })
          await loadContestants()
        } catch {
          uni.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    }
  })
}

async function chooseFile() {
  if (!selectedCompetitionId.value) {
    uni.showToast({ title: '请先选择一个比赛', icon: 'none' })
    return
  }

  // H5 环境使用 input file
  // #ifdef H5
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.csv,.txt,.xlsx,.xls'
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const fileName = file.name.toLowerCase()
    let contestantsData = []

    uni.showLoading({ title: '正在导入...' })
    
    try {
      // Excel 文件处理
      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        // 动态加载 xlsx 库
        if (typeof XLSX === 'undefined') {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script')
            script.src = 'https://cdn.bootcdn.net/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
            script.onload = resolve
            script.onerror = () => reject(new Error('加载Excel解析库失败'))
            document.head.appendChild(script)
          })
        }
        
        const arrayBuffer = await file.arrayBuffer()
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
        
        console.log('Excel数据:', jsonData)
        
        if (jsonData.length < 2) {
          uni.showToast({ title: 'Excel文件数据不足', icon: 'none', duration: 3000 })
          uni.hideLoading()
          return
        }
        
        contestantsData = parseExcelData(jsonData)
      } else {
        // CSV 文件处理
        const fileContent = await file.text()
        console.log('文件内容:', fileContent.substring(0, 200))
        contestantsData = parseCSVData(fileContent)
      }
      
      console.log('解析数据:', contestantsData)

      if (!contestantsData || contestantsData.length === 0) {
        uni.showToast({ title: '未找到有效数据，请检查文件格式', icon: 'none', duration: 3000 })
      } else {
        const result = await contestantApi.batchCreate(selectedCompetitionId.value, contestantsData)
        console.log('导入结果:', result)
        if (result.success) {
          uni.showToast({ title: `成功导入 ${contestantsData.length} 名选手`, icon: 'success' })
          await loadContestants()
        } else {
          uni.showToast({ title: result.message || '导入失败', icon: 'none' })
        }
      }
    } catch (err) {
      console.error('导入失败:', err)
      uni.showToast({ title: '导入失败: ' + (err.message || '请检查文件格式'), icon: 'none' })
    } finally {
      uni.hideLoading()
    }
  }
  input.click()
  return
  // #endif

  // 非H5环境
  // #ifndef H5
  const chooseFileApi = uni.chooseMessageFile ? uni.chooseMessageFile : uni.chooseFile
  if (!chooseFileApi) {
    uni.showToast({ title: '当前环境不支持文件选择', icon: 'none' })
    return
  }
  
  chooseFileApi({
    count: 1,
    extension: ['csv', 'txt', 'xlsx', 'xls'],
    success: async (res) => {
      const tempFilePath = res.tempFiles[0].path

      uni.showLoading({ title: '正在导入...' })
      
      try {
        let fileContent = ''
        
        if (uni.getFileSystemManager) {
          const fs = uni.getFileSystemManager()
          fileContent = await new Promise((resolve, reject) => {
            fs.readFile({
              filePath: tempFilePath,
              encoding: 'utf-8',
              success: (res) => resolve(res.data),
              fail: (err) => reject(err)
            })
          })
        } else {
          const response = await fetch(tempFilePath)
          fileContent = await response.text()
        }

        const contestantsData = parseCSVData(fileContent)

        if (!contestantsData || contestantsData.length === 0) {
          uni.showToast({ title: '未找到有效数据', icon: 'none' })
        } else {
          const result = await contestantApi.batchCreate(selectedCompetitionId.value, contestantsData)
          if (result.success) {
            uni.showToast({ title: `成功导入 ${contestantsData.length} 名选手`, icon: 'success' })
            await loadContestants()
          } else {
            uni.showToast({ title: result.message || '导入失败', icon: 'none' })
          }
        }
      } catch (err) {
        console.error('导入失败:', err)
        uni.showToast({ title: '导入失败，请检查文件格式', icon: 'none' })
      } finally {
        uni.hideLoading()
      }
    },
    fail: () => {
    }
  })
  // #endif
}

function parseCSVData(csvContent) {
  const lines = csvContent.trim().split('\n')
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map(h => h.trim())

  const nameIdx = headers.findIndex(h => h === '姓名')
  const nianDuanIdx = headers.findIndex(h => h === '年段' || h === '年级')
  const classIdx = headers.findIndex(h => h === '班级')
  const groupIdx = headers.findIndex(h => h === '组别')
  const typeIdx = headers.findIndex(h => h === '类别')
  const programIdx = headers.findIndex(h => h === '作品')

  if (nameIdx === -1) {
    uni.showToast({ title: '文件必须包含姓名列', icon: 'none' })
    return []
  }

  const contestants = []
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim())
    const name = values[nameIdx]
    if (!name) continue

    const nianDuan = nianDuanIdx !== -1 ? values[nianDuanIdx] : ''
    const className = classIdx !== -1 ? values[classIdx] : ''
    const groupRaw = groupIdx !== -1 ? values[groupIdx] : ''
    const typeRaw = typeIdx !== -1 ? values[typeIdx] : ''
    const programName = programIdx !== -1 ? values[programIdx] : ''

    const grade = extractGradeFromNianDuan(nianDuan)
    const group = groupRaw.includes('小低') || groupRaw === 'junior' ? 'junior' : 'senior'
    const school = className ? `${nianDuan.replace(/[一二三四五六七八九]/g, '')}${className}班` : ''

    contestants.push({
      name,
      programName: programName || '',
      grade,
      school,
      programType: typeRaw || '',
      group,
      orderNumber: i
    })
  }

  return contestants
}

function parseExcelData(jsonData) {
  if (!jsonData || jsonData.length < 2) return []
  
  const headers = jsonData[0].map(h => String(h || '').trim())
  
  const nameIdx = headers.findIndex(h => h === '姓名')
  const nianDuanIdx = headers.findIndex(h => h === '年段' || h === '年级')
  const classIdx = headers.findIndex(h => h === '班级')
  const groupIdx = headers.findIndex(h => h === '组别')
  const typeIdx = headers.findIndex(h => h === '类别')
  const programIdx = headers.findIndex(h => h === '作品')

  if (nameIdx === -1) {
    uni.showToast({ title: '文件必须包含姓名列', icon: 'none' })
    return []
  }

  const contestants = []
  for (let i = 1; i < jsonData.length; i++) {
    const values = jsonData[i].map(v => String(v || '').trim())
    const name = values[nameIdx]
    if (!name) continue

    const nianDuan = nianDuanIdx !== -1 ? values[nianDuanIdx] : ''
    const className = classIdx !== -1 ? values[classIdx] : ''
    const groupRaw = groupIdx !== -1 ? values[groupIdx] : ''
    const typeRaw = typeIdx !== -1 ? values[typeIdx] : ''
    const programName = programIdx !== -1 ? values[programIdx] : ''

    const grade = extractGradeFromNianDuan(nianDuan)
    const group = groupRaw.includes('小低') || groupRaw === 'junior' ? 'junior' : 'senior'
    const school = className ? `${nianDuan.replace(/[一二三四五六七八九]/g, '')}${className}班` : ''

    contestants.push({
      name,
      programName: programName || '',
      grade,
      school,
      programType: typeRaw || '',
      group,
      orderNumber: i
    })
  }

  return contestants
}

function extractGradeFromNianDuan(nianDuan) {
  if (!nianDuan) return 1
  if (/一|1/.test(nianDuan)) return 1
  if (/二|2/.test(nianDuan)) return 2
  if (/三|3/.test(nianDuan)) return 3
  if (/四|4/.test(nianDuan)) return 4
  if (/五|5/.test(nianDuan)) return 5
  if (/六|6/.test(nianDuan)) return 6
  return 1
}

function downloadTemplate() {
  const template = `序号,姓名,年段,班级,组别,类别,作品
1,张三,五年级,504,小低组,钢琴,《放马曲》
2,李四,六年级,603,小高组,钢琴,《翻身的日子》`
  const fs = uni.getFileSystemManager()
  const tempFilePath = `${uni.env.USER_DATA_PATH}/选手导入模板.csv`

  fs.writeFile({
    filePath: tempFilePath,
    data: template,
    encoding: 'utf-8',
    success: () => {
      uni.saveFile({
        tempFilePath,
        success: () => {
          uni.showToast({ title: '模板已保存', icon: 'success' })
        }
      })
    },
    fail: () => {
      uni.showToast({ title: '保存失败', icon: 'none' })
    }
  })
}
</script>

<style scoped>
.contestants-layout {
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
  gap: 16rpx;
}

.btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  font-size: 26rpx;
  border: none;
  transition: all 0.2s;
}

.btn:active {
  transform: scale(0.96);
  opacity: 0.9;
}

.btn-icon {
  font-size: 28rpx;
}

.btn-outline {
  background: #f9fafb;
  color: #374151;
  border: 2rpx solid #e5e7eb;
}

.btn-primary {
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  color: white;
}

.header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.title-section {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.page-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #111827;
}

.competition-tag {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  width: fit-content;
}

.tag-icon {
  font-size: 24rpx;
}

.tag-name {
  font-size: 24rpx;
  color: #4f46e5;
  font-weight: 500;
}

.stats-row {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 36rpx;
  font-weight: 800;
  color: #111827;
}

.stat-value.success {
  color: #10b981;
}

.stat-label {
  display: block;
  font-size: 22rpx;
  color: #9ca3af;
  margin-top: 4rpx;
}

.stat-divider {
  width: 2rpx;
  height: 48rpx;
  background: #e5e7eb;
}

.toolbar {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.search-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background: white;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  padding: 0 20rpx;
  height: 80rpx;
  transition: all 0.2s;
}

.search-wrapper:focus-within {
  border-color: #4f46e5;
  box-shadow: 0 0 0 4rpx rgba(79, 70, 229, 0.1);
}

.search-icon {
  font-size: 28rpx;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 28rpx;
  color: #111827;
}

.placeholder {
  color: #9ca3af;
}

.clear-btn {
  font-size: 24rpx;
  color: #9ca3af;
  padding: 8rpx;
}

.list-section {
  background: white;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.contestants-scroll {
  height: calc(100vh - 400rpx);
}

.contestants-list {
  padding: 0 24rpx;
}

.contestant-item {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 28rpx 0;
  border-bottom: 1rpx solid #f3f4f6;
}

.contestant-item:last-child {
  border-bottom: none;
}

.contestant-item.completed {
  opacity: 0.7;
}

.item-order {
  width: 64rpx;
  height: 64rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
  color: #4f46e5;
  font-size: 28rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.item-order.done {
  background: linear-gradient(135deg, #ecfdf5, #d1fae5);
  color: #10b981;
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-main {
  margin-bottom: 8rpx;
}

.item-name {
  font-size: 30rpx;
  font-weight: 600;
  color: #111827;
  display: block;
  margin-bottom: 4rpx;
}

.item-program {
  font-size: 26rpx;
  color: #6b7280;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.meta-badge {
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  font-size: 20rpx;
  font-weight: 500;
}

.meta-badge.junior {
  background: #ecfdf5;
  color: #10b981;
}

.meta-badge.senior {
  background: #fef3c7;
  color: #d97706;
}

.meta-text {
  font-size: 22rpx;
  color: #9ca3af;
}

.item-score {
  text-align: right;
  min-width: 100rpx;
}

.score-value {
  font-size: 32rpx;
  font-weight: 700;
  color: #4f46e5;
}

.score-pending {
  font-size: 24rpx;
  color: #d1d5db;
}

.item-actions {
  display: flex;
  gap: 8rpx;
}

.action-btn {
  width: 64rpx;
  height: 64rpx;
  border-radius: 12rpx;
  background: #f9fafb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
}

.action-btn:active {
  transform: scale(0.9);
}

.action-btn.danger {
  background: #fef2f2;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
}

.loading-more,
.no-more {
  text-align: center;
  padding: 32rpx 0;
  font-size: 26rpx;
  color: #9ca3af;
}

.empty-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #6b7280;
  margin-bottom: 32rpx;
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
  max-height: 90vh;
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
  max-height: 60vh;
  overflow-y: auto;
}

.form-item {
  margin-bottom: 28rpx;
}

.form-item:last-child {
  margin-bottom: 0;
}

.form-row {
  display: flex;
  gap: 24rpx;
}

.form-item.half {
  flex: 1;
}

.form-label {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-bottom: 12rpx;
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  padding: 0 20rpx;
  height: 88rpx;
  transition: all 0.2s;
}

.input-wrapper.focused {
  border-color: #4f46e5;
  background: white;
  box-shadow: 0 0 0 4rpx rgba(79, 70, 229, 0.1);
}

.input-wrapper.error {
  border-color: #ef4444;
}

.form-input {
  flex: 1;
  height: 100%;
  font-size: 28rpx;
  color: #111827;
}

.form-error {
  display: block;
  font-size: 22rpx;
  color: #ef4444;
  margin-top: 8rpx;
}

.stepper-wrapper {
  display: flex;
  align-items: center;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  overflow: hidden;
  height: 80rpx;
}

.stepper-wrapper.wide {
  width: 100%;
}

.stepper-btn {
  width: 80rpx;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f3f4f6;
  color: #4f46e5;
  font-size: 32rpx;
  font-weight: 600;
}

.stepper-btn:active {
  background: #e5e7eb;
}

.stepper-value {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
}

.group-selector {
  display: flex;
  gap: 12rpx;
}

.group-option {
  flex: 1;
  padding: 20rpx;
  text-align: center;
  background: #f9fafb;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  font-size: 26rpx;
  font-weight: 500;
  color: #6b7280;
  transition: all 0.2s;
}

.group-option.active {
  border-color: #4f46e5;
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
  color: #4f46e5;
}

.modal-footer {
  display: flex;
  gap: 20rpx;
  padding: 24rpx 40rpx;
  background: #f9fafb;
  border-top: 1rpx solid #f3f4f6;
}

.modal-footer .btn {
  flex: 1;
  justify-content: center;
}

.btn-cancel {
  background: white;
  color: #6b7280;
  border: 2rpx solid #e5e7eb;
}

.btn-confirm {
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  color: white;
}

.btn-confirm[disabled] {
  background: #d1d5db;
}
</style>