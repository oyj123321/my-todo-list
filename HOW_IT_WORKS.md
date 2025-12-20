# 工作原理详解

## 核心机制

### 1. 文件分离策略

```
开发环境（本地）：
├── config.secret.js          ← 真实 API Key（本地存在，不会被 Git 追踪）
└── config.secret.example.js  ← 配置模板（Git 追踪）

代码仓库（GitHub）：
└── config.secret.example.js  ← 只有模板，没有真实密钥
```

### 2. .gitignore 工作机制

`.gitignore` 文件告诉 Git：**忽略这些文件，不要追踪它们**

```gitignore
# 当 Git 执行 git add . 时，会跳过这些文件
miniprogram/utils/config.secret.js
```

**验证方法**：
```bash
# 查看哪些文件会被忽略
git status

# 如果 config.secret.js 被正确忽略，它不会出现在 git status 的输出中
```

### 3. 代码导入机制

#### 步骤 1：代码尝试导入配置文件

```javascript
// aiService.js
import { SECRET_CONFIG } from './config.secret.js';
```

**关键点**：
- 如果 `config.secret.js` 不存在，小程序编译时会报错
- 这就是为什么需要先创建 `config.secret.js` 文件

#### 步骤 2：使用 getter 动态获取

```javascript
static get API_KEY() {
  const key = SECRET_CONFIG?.DEEPSEEK_API_KEY;
  // 验证逻辑...
  return key;
}
```

**为什么使用 getter？**
- 每次访问 `AIService.API_KEY` 时都会重新读取
- 可以在运行时检查配置是否有效
- 如果配置有问题，可以给出友好的错误提示

#### 步骤 3：在代码中使用

```javascript
// 之前：直接使用静态属性
header: {
  'Authorization': `Bearer ${AIService.API_KEY}`
}

// 现在：通过 getter 动态获取（代码看起来一样，但更安全）
header: {
  'Authorization': `Bearer ${AIService.API_KEY}`  // 这里会调用 getter
}
```

## 完整使用流程

### 对于开发者（第一次使用）

```bash
# 1. 克隆项目
git clone https://github.com/your-username/your-repo.git
cd your-repo

# 2. 创建配置文件
cp miniprogram/utils/config.secret.example.js miniprogram/utils/config.secret.js

# 3. 编辑配置文件，填入真实的 API Key
# 使用文本编辑器打开 config.secret.js，将 'your-deepseek-api-key-here' 替换为真实 Key

# 4. 运行项目
# config.secret.js 不会被提交到 Git，只有开发者本地有
```

### 对于维护者（开源项目）

```bash
# 1. 提交代码时，Git 会自动忽略 config.secret.js
git add .
git status  # config.secret.js 不会出现在列表中

# 2. 提交代码
git commit -m "feat: 添加 AI 功能"
git push    # 只有 config.secret.example.js 会被推送，没有真实密钥
```

## 安全机制层级

### 层级 1：文件级保护（.gitignore）
- **作用**：防止敏感文件被提交到 Git
- **保护范围**：整个文件

### 层级 2：代码级验证（getter 验证）
- **作用**：运行时检查配置是否有效
- **保护范围**：防止使用无效或占位符配置

### 层级 3：文档级说明（README + SECURITY.md）
- **作用**：提醒开发者注意安全
- **保护范围**：提高安全意识

## 常见问题

### Q: 如果 config.secret.js 不存在会怎样？
A: 小程序编译时会报错，提示找不到模块。这是**预期的行为**，提醒开发者需要创建配置文件。

### Q: 如果忘记创建 config.secret.js 怎么办？
A: 代码中有错误提示，会引导开发者复制 `config.secret.example.js`。

### Q: .gitignore 能防止已经提交的文件吗？
A: **不能**。如果文件已经被 Git 追踪，需要先执行：
```bash
git rm --cached miniprogram/utils/config.secret.js
```
然后再提交 `.gitignore`。

### Q: 这种方式真的安全吗？
A: 对于开源项目来说是**相对安全**的，因为：
- ✅ 真实密钥不会被提交到公开仓库
- ⚠️ 但前端代码中仍然包含 API 调用逻辑（API Key 会被编译到小程序中）
- 💡 **最佳实践**：生产环境应使用云函数，将 API Key 存储在服务端

## 进阶：云函数方案（推荐）

更安全的方案是将 API 调用移到云函数中：

```
小程序前端         云函数          第三方 API
    │               │                │
    ├─请求─────────>│                │
    │               ├─带 API Key───>│
    │               │<─响应──────────┤
    │<─结果─────────┤                │
```

这样 API Key 完全不会暴露在前端代码中。

