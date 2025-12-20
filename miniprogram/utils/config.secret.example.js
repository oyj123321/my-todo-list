// config.secret.example.js - 敏感配置示例文件
// 
// 使用说明：
// 1. 复制此文件为 config.secret.js
// 2. 填入真实的 API Key 和配置信息
// 3. config.secret.js 已被 .gitignore 排除，不会被提交到代码仓库

/**
 * 敏感配置信息
 * 此文件包含 API Key 等敏感信息，不应提交到版本控制系统
 */
export const SECRET_CONFIG = {
  // DeepSeek API Key
  // 获取地址：https://platform.deepseek.com/
  DEEPSEEK_API_KEY: 'your-deepseek-api-key-here',
  
  // 其他敏感配置可以在这里添加
  // 例如：数据库连接字符串、第三方服务密钥等
};

