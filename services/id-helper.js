/**
 * 统一ID处理工具
 * 解决项目中 id/_id/Id 混用问题
 *
 * 问题根源：
 * 1. 数据库层：uniCloud 默认使用 _id 字段
 * 2. API转换层：snakeToCamel() 将 _id 转换为 Id（大写I）
 * 3. 业务代码层：代码中使用 id（小写）
 *
 * 解决方案：
 * - 创建统一的 ID 获取函数
 * - 规范化所有 ID 字段的访问方式
 * - 提供类型安全的 ID 处理方法
 */

/**
 * 从对象中获取ID字段
 * 兼容三种命名格式：id, _id, Id
 *
 * @param {Object} obj - 包含ID的对象
 * @returns {string} ID字符串，如果都不存在则返回空字符串
 */
export function getId(obj) {
  if (!obj) return ''

  // 优先级顺序：
  // 1. id - 标准小写（业务代码常用）
  // 2. _id - uniCloud默认（数据库原始格式）
  // 3. Id - 驼峰转换后（API转换后的格式）
  return obj.id || obj._id || obj.Id || ''
}

/**
 * 获取比赛对象的ID
 * @param {Object} competition - 比赛对象
 * @returns {string}
 */
export function getCompetitionId(competition) {
  return getId(competition)
}

/**
 * 获取选手对象的ID
 * @param {Object} contestant - 选手对象
 * @returns {string}
 */
export function getContestantId(contestant) {
  return getId(contestant)
}

/**
 * 获取评分对象的ID
 * @param {Object} score - 评分对象
 * @returns {string}
 */
export function getScoreId(score) {
  return getId(score)
}

/**
 * 判断两个对象是否是同一个实体（通过ID比较）
 * @param {Object} obj1 - 对象1
 * @param {Object} obj2 - 对象2
 * @returns {boolean}
 */
export function isSameEntity(obj1, obj2) {
  if (!obj1 || !obj2) return false

  const id1 = getId(obj1)
  const id2 = getId(obj2)

  if (!id1 || !id2) return false

  return id1 === id2
}

/**
 * 在数组中查找指定ID的对象
 * @param {Array} list - 对象数组
 * @param {string|Object} targetIdOrObj - 目标ID或对象
 * @returns {Object|null} 找到的对象，未找到返回null
 */
export function findById(list, targetIdOrObj) {
  if (!list || !list.length) return null

  const targetId = typeof targetIdOrObj === 'string'
    ? targetIdOrObj
    : getId(targetIdOrObj)

  if (!targetId) return null

  return list.find(item => getId(item) === targetId) || null
}

/**
 * 在数组中查找指定ID的索引
 * @param {Array} list - 对象数组
 * @param {string|Object} targetIdOrObj - 目标ID或对象
 * @returns {number} 索引位置，未找到返回-1
 */
export function findIndexById(list, targetIdOrObj) {
  if (!list || !list.length) return -1

  const targetId = typeof targetIdOrObj === 'string'
    ? targetIdOrObj
    : getId(targetIdOrObj)

  if (!targetId) return -1

  return list.findIndex(item => getId(item) === targetId)
}

/**
 * 检查对象是否包含有效的ID
 * @param {Object} obj - 要检查的对象
 * @returns {boolean}
 */
export function hasValidId(obj) {
  return !!getId(obj)
}

/**
 * 验证ID格式是否合法（24位十六进制字符串，MongoDB ObjectID格式）
 * @param {string} id - 要验证的ID
 * @returns {boolean}
 */
export function isValidMongoId(id) {
  if (typeof id !== 'string') return false
  // MongoDB ObjectId 是24位十六进制字符串
  return /^[a-fA-F0-9]{24}$/.test(id)
}

/**
 * 安全地提取对象中的多个ID字段信息
 * 用于调试和日志记录
 * @param {Object} obj - 对象
 * @returns {Object} 包含所有ID变体的对象
 */
export function extractAllIds(obj) {
  if (!obj) return {}

  return {
    id: obj.id || undefined,
    _id: obj._id || undefined,
    Id: obj.Id || undefined,
    effectiveId: getId(obj),
    isValid: hasValidId(obj),
    isMongoId: isValidMongoId(getId(obj))
  }
}

/**
 * 批量处理对象数组，统一添加标准化的 id 字段
 * 将各种格式的ID统一映射到标准的 id 字段
 * @param {Array} list - 对象数组
 * @returns {Array} 处理后的新数组（不修改原数组）
 */
export function normalizeIds(list) {
  if (!Array.isArray(list)) return []

  return list.map(item => ({
    ...item,
    id: getId(item), // 强制使用统一的 id 字段
    _originalIds: extractAllIds(item) // 保留原始ID用于调试
  }))
}

// 导出默认对象，方便按需导入
export default {
  getId,
  getCompetitionId,
  getContestantId,
  getScoreId,
  isSameEntity,
  findById,
  findIndexById,
  hasValidId,
  isValidMongoId,
  extractAllIds,
  normalizeIds
}
