# 云开发 quickstart

这是云开发的快速启动指引，其中演示了如何上手使用云开发的三大基础能力：

- 数据库：一个既可在小程序前端操作，也能在云函数中读写的 JSON 文档型数据库
- 文件存储：在小程序前端直接上传/下载云端文件，在云开发控制台可视化管理
- 云函数：在云端运行的代码，微信私有协议天然鉴权，开发者只需编写业务逻辑代码

## 快速开始

### 1. 配置敏感信息

项目使用了 DeepSeek AI API，需要配置 API Key：

1. 复制配置文件模板：
   ```bash
   cp miniprogram/utils/config.secret.example.js miniprogram/utils/config.secret.js
   ```

2. 编辑 `miniprogram/utils/config.secret.js`，填入您的 DeepSeek API Key：
   ```javascript
   export const SECRET_CONFIG = {
     DEEPSEEK_API_KEY: 'your-actual-api-key-here',
   };
   ```

3. 获取 API Key：
   - 访问 [DeepSeek 平台](https://platform.deepseek.com/)
   - 注册/登录账号
   - 在控制台创建 API Key

**重要提示**：
- `config.secret.js` 文件已被 `.gitignore` 排除，不会被提交到代码仓库
- 请勿将真实的 API Key 提交到版本控制系统
- 生产环境建议使用云函数调用 API，避免在前端暴露密钥

### 2. 安装依赖

```bash
npm install
```

### 3. 使用微信开发者工具

1. 使用微信开发者工具打开项目
2. 配置小程序 AppID
3. 启用云开发功能
4. 开始开发

## 参考文档

- [云开发文档](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html)
- [DeepSeek API 文档](https://platform.deepseek.com/api-docs/)

## 安全说明

本项目已移除硬编码的 API Key，所有敏感配置均在 `config.secret.js` 中管理（该文件已被 `.gitignore` 排除）。

如需开源或分享代码，请确保：
1. ✅ `config.secret.js` 未被提交到代码仓库
2. ✅ `.gitignore` 已正确配置
3. ✅ 已创建 `config.secret.example.js` 作为配置模板

