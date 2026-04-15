'use strict';
exports.main = async (event, context) => {
  const { password } = event
  
  const adminPassword = process.env.ADMIN_PASSWORD || 'arts2024admin'
  
  if (!password) {
    return { success: false, message: '请输入密码' }
  }
  
  if (password !== adminPassword) {
    return { success: false, message: '密码错误' }
  }
  
  const token = 'admin_' + Date.now() + '_' + Math.random().toString(36).substr(2, 16)
  
  return {
    success: true,
    token,
    expiresIn: 7200000
  }
}
