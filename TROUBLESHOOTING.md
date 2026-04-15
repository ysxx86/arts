# 问题排查指南：比赛控制页面"加载比赛失败"

## 问题描述
点击"进入管理"后，比赛控制页面显示"加载比赛失败"错误。

## 排查步骤

### 第一步：查看浏览器控制台日志

打开浏览器开发者工具（F12），切换到Console标签页，查找以下关键日志：

```
=== 开始加载比赛数据 ===
competitionId: [你的比赛ID]
```

### 第二步：根据日志判断问题类型

#### 情况A：如果看到 "❌ 比赛信息为空！"
**原因**：云函数返回了空数据或比赛不存在
**解决方案**：
1. 检查比赛ID是否正确
2. 确认数据库中该比赛是否存在
3. 清除缓存后重试

#### 情况B：如果看到 "❌ 加载比赛数据失败:"
**原因**：API调用异常
**查看错误详情**：
- `message`: 具体错误信息
- `stack`: 错误堆栈
- `competitionId`: 使用的比赛ID

**常见错误及解决方案**：

##### 错误1：网络超时
```
message: "timeout"
```
**解决**：检查网络连接，刷新页面重试

##### 错误2：云函数未找到
```
message: "function not found"
```
**解决**：上传缺失的云函数到云端

##### 错误3：权限不足
```
message: "permission denied"
```
**解决**：检查uniCloud权限配置

##### 错误4：数据库查询失败
```
message: "database query failed"
```
**解决**：检查数据库索引和数据格式

#### 情况C：如果看到 "✅ 比赛信息已设置" 但后续出错
**原因**：选手列表加载或ID匹配问题
**查看日志**：
- `选手列表响应:` - 检查API返回格式
- `✅ 选手列表已加载，数量:` - 确认选手数量
- `第一位选手的ID字段:` - 检查ID字段名
- `当前选手ID:` - 检查currentContestantId值
- `⚠️ 未找到匹配的选手` - ID不匹配

### 第三步：常见问题修复

#### 问题1：ID字段不一致
**现象**：选手已加载但无法匹配
**日志示例**：
```
当前选手ID: abc123
可用选手IDs: [{_id: 'abc123', ...}]
⚠️ 未找到匹配的选手
```
**原因**：代码使用多种ID字段名（id/_id/Id），但实际数据只使用其中一种
**临时解决**：修改代码统一使用 `_id`

#### 问题2：缓存导致旧数据
**现象**：修改后仍显示旧数据
**解决**：
```javascript
// 在控制台执行
localStorage.clear()
// 或清除特定缓存
cache.delete('competition_[你的ID]')
```

#### 问题3：云函数未部署
**现象**：404错误或函数未找到
**解决**：
1. 打开HBuilderX
2. 右键点击云函数文件夹
3. 选择"上传部署"
4. 等待部署完成

### 第四步：验证修复效果

修复后的正常日志应该如下：

```
=== 开始加载比赛数据 ===
competitionId: 69dfae3fa7c4324f7b9f3480
获取到的比赛信息: {Id: '...', name: '...', status: 'pending', ...}
比赛信息类型: object
✅ 比赛信息已设置: 测试比赛 状态: pending
选手列表响应: {success: true, data: Array(7)}
✅ 选手列表已加载，数量: 7
第一位选手的ID字段: {id: undefined, _id: '...', Id: undefined}
ℹ️ currentContestantId为空，比赛尚未开始
=== 数据加载完成 ===
```

### 第五步：如果仍有问题

请收集以下信息并反馈：

1. **完整的控制台日志**（从"开始加载"到结束）
2. **Network面板截图**（筛选XHR请求）
3. **具体操作步骤**
   - 从哪个页面点击的"进入管理"
   - 比赛是否刚创建
   - 是否已经添加了选手

## 技术细节

### 数据流图
```
用户点击"进入管理"
    ↓
onMounted() 触发
    ↓
loadCompetitionData() 执行
    ↓
├─→ competitionApi.getById(competitionId)
│      ↓
│   调用 arts-admin-get-competitions 云函数
│      ↓
│   返回比赛对象
│
├─→ contestantApi.getByCompetition(competitionId)
│      ↓
│   调用 arts-admin-get-contestants 云函数
│      ↓
│   返回选手数组
│
├─→ 匹配 currentContestantId
│      ↓
│   设置 currentContestant
│
└─→ loadCurrentScores()
         ↓
      获取评分数据
```

### 关键代码位置
- 页面入口：[index.vue:265-277](pages/admin/competition/index.vue)
- 数据加载：[index.vue:280-326](pages/admin/competition/index.vue)
- API定义：[services/api.js:48-54](services/api.js)
- 云函数实现：[arts-admin-get-competitions](uniCloud-aliyun/cloudfunctions/arts-admin-get-competitions)

## 预防措施

1. **添加数据验证**：在关键步骤检查数据有效性
2. **详细错误日志**：记录足够的信息用于排查
3. **友好的错误提示**：向用户展示可理解的错误信息
4. **缓存策略**：合理设置缓存时间，提供手动清除选项
5. **单元测试**：为关键函数编写测试用例

## 相关文件清单

- `/pages/admin/competition/index.vue` - 比赛控制页面
- `/services/api.js` - API接口定义
- `/services/cache.js` - 缓存管理
- `/services/polling.js` - 智能轮询
- `/uniCloud-aliyun/cloudfunctions/arts-admin-get-competitions/` - 获取比赛云函数
- `/uniCloud-aliyun/cloudfunctions/arts-admin-get-contestants/` - 获取选手云函数
