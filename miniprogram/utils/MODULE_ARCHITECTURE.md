# 模块化架构说明

## 📁 模块结构

### 核心配置模块
- **`config.js`** - 应用配置常量
  - 所有可配置项集中管理
  - 任务限制、经验奖励、游戏币、AI配置、VIP配置、充值配置等

### 数据访问层
- **`db.js`** - 数据访问层（任务列表和英雄数据）
  - `getTodoList()` / `saveTodoList()` - 任务列表
  - `getHeroStats()` / `saveHeroStats()` - 英雄数据
  - `addExp()` - 增加经验值并处理升级逻辑
  - **向后兼容导出**：保留旧函数接口，内部调用新服务模块

### 业务逻辑模块

#### 任务管理
- **`taskManager.js`** - 任务管理模块
  - `canAddTask()` - 检查是否可以添加任务（每日限制）
  - `createTask()` - 创建新任务对象
  - `addTaskToList()` - 添加任务到列表
  - `toggleTask()` - 切换任务完成状态
  - `deleteTask()` - 删除任务
  - `batchAddTasks()` - 批量添加任务（AI拆解）

#### 奖励系统
- **`rewardSystem.js`** - 奖励系统模块
  - `completeTask()` - 完成任务并给予奖励
  - `calculateLevelUpReward()` - 计算升级奖励
  - `generateRewardInfo()` - 生成奖励提示信息

#### 用户服务
- **`userService.js`** - 用户服务模块
  - `getUserInfo()` / `saveUserInfo()` - 用户信息
  - `checkVipStatus()` / `setVip()` / `isVip()` - VIP管理
  - `getCoins()` / `addCoins()` / `spendCoins()` - 游戏币管理
  - `getAIUsageCount()` / `recordAIUsage()` - AI使用次数
  - `checkAIPermission()` - AI使用权限检查

#### 排行榜服务
- **`rankService.js`** - 排行榜和好友服务模块
  - `getRankList()` - 获取全局排行榜
  - `getFriendRankList()` - 获取好友排行榜
  - `getFriends()` / `saveFriends()` - 好友列表
  - `addFriendByUid()` / `removeFriend()` - 好友管理

#### AI服务
- **`aiService.js`** - AI服务模块
  - `checkPermission()` - 检查AI使用权限
  - `decomposeTask()` - 调用AI API拆解任务
  - `processDecomposedTasks()` - 处理AI返回的任务
  - `getUsageTip()` - 获取使用提示文本
  - `deductCost()` - 扣除使用费用

### 工具模块

#### 进度计算
- **`progressCalculator.js`** - 进度计算模块
  - `calculate()` - 计算任务完成进度
  - `getPendingCount()` / `getFinishedCount()` - 获取任务数量
  - `getCompletionMessage()` - 生成完成消息

#### 数据验证
- **`dataValidator.js`** - 数据验证模块
  - `validateTask()` - 验证任务数据
  - `validateTaskList()` - 验证任务列表
  - `normalizeTask()` - 规范化任务数据
  - `normalizeTaskList()` - 规范化任务列表

#### 导航工具
- **`navigation.js`** - 页面导航工具模块
  - `goToMine()` - 跳转到个人中心
  - `goRank()` - 跳转到排行榜
  - `goToShop()` - 跳转到商城
  - `goToFriends()` - 跳转到好友页面
  - `goBack()` - 返回上一页

#### UI辅助工具
- **`uiHelper.js`** - UI交互辅助工具模块
  - `showRewardToast()` - 显示奖励提示Toast
  - `showSuccess()` / `showError()` - 显示提示
  - `showLoading()` / `hideLoading()` - 加载提示
  - `showConfirm()` - 显示确认对话框

## 🔄 模块依赖关系

```
config.js (配置)
    ↑
    ├── db.js (数据访问)
    ├── taskManager.js
    ├── rewardSystem.js
    ├── userService.js
    ├── rankService.js
    ├── aiService.js
    └── dataValidator.js

userService.js
    ↑
    ├── db.js (addExp 调用 UserService.addCoins)
    └── aiService.js

taskManager.js
    ↑
    ├── db.js
    └── dataValidator.js

aiService.js
    ↑
    ├── userService.js
    └── taskManager.js
```

## 📝 使用示例

### 在页面中使用模块

```javascript
// pages/index/index.js
import * as db from '../../utils/db.js';
import { TaskManager } from '../../utils/taskManager.js';
import { RewardSystem } from '../../utils/rewardSystem.js';
import { AIService } from '../../utils/aiService.js';
import { Navigation } from '../../utils/navigation.js';
import { UIHelper } from '../../utils/uiHelper.js';

Page({
  // 添加任务
  addTodo() {
    const canAdd = TaskManager.canAddTask(this.data.todoList);
    if (!canAdd.ok) {
      UIHelper.showError(canAdd.message);
      return;
    }
    
    const newTask = TaskManager.createTask(content, isUrgent);
    const newList = TaskManager.addTaskToList(this.data.todoList, newTask);
    this.setData({ todoList: newList });
    db.saveTodoList(newList);
  },
  
  // AI拆解
  async askAI() {
    const permission = AIService.checkPermission();
    if (!permission.ok) {
      // 处理权限问题
      return;
    }
    
    const result = await AIService.decomposeTask(goal);
    // 处理结果
  },
  
  // 导航
  goToMine() {
    Navigation.goToMine();
  }
});
```

## 🎯 模块化优势

1. **职责清晰**：每个模块只负责一个特定功能
2. **易于维护**：修改某个功能只需修改对应模块
3. **代码复用**：模块可以在多个页面中复用
4. **易于测试**：每个模块可以独立测试
5. **向后兼容**：`db.js` 保留旧接口，不影响现有代码

## 🔧 迁移指南

### 从旧代码迁移到新模块

**旧代码：**
```javascript
import * as db from '../../utils/db.js';

// 检查VIP
const isVip = db.isVip();

// 获取游戏币
const coins = db.getCoins();

// 添加好友
const result = db.addFriendByUid(uid);
```

**新代码（推荐）：**
```javascript
import { UserService } from '../../utils/userService.js';
import { RankService } from '../../utils/rankService.js';

// 检查VIP
const vipStatus = UserService.checkVipStatus();
const isVip = vipStatus.isVip;

// 获取游戏币
const coins = UserService.getCoins();

// 添加好友
const result = RankService.addFriendByUid(uid);
```

**向后兼容（仍可使用）：**
```javascript
import * as db from '../../utils/db.js';

// 这些函数仍然可用，内部会调用新模块
const isVip = db.isVip();
const coins = db.getCoins();
const result = db.addFriendByUid(uid);
```

## 📚 相关文档

- `README.md` - 模块使用说明
- `MODULARIZATION_SUMMARY.md` - 模块化工作总结

