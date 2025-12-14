# 工具模块说明

## 模块化架构

代码已按功能拆分为独立模块，提升可维护性和可扩展性。

## 模块列表

### 1. `config.js` - 配置管理
**作用**：集中管理所有配置常量

**包含内容**：
- 任务限制配置（每日任务上限、任务名长度）
- 经验奖励配置（紧急/普通任务经验值）
- 游戏币奖励配置（任务奖励、升级奖励）
- AI功能配置（免费次数、使用费用、VIP等级要求）
- VIP配置（价格、天数、新用户赠送）
- 充值配置（汇率、赠送规则）
- 存储Key配置

**使用方式**：
```javascript
import { CONFIG } from './config.js';

const maxTasks = CONFIG.MAX_TASKS_PER_DAY;
const urgentExp = CONFIG.EXP.URGENT;
```

### 2. `taskManager.js` - 任务管理
**作用**：封装所有任务相关的操作逻辑

**主要功能**：
- `getTodayTimeRange()` - 获取今天的时间范围
- `countTodayTasks()` - 统计今天创建的任务数量
- `canAddTask()` - 检查是否可以添加任务（防刷）
- `createTask()` - 创建新任务对象
- `addTaskToList()` - 添加任务到列表（处理紧急任务插队）
- `toggleTask()` - 切换任务完成状态
- `markTaskRewarded()` - 标记任务已获得奖励
- `deleteTask()` - 删除任务
- `batchAddTasks()` - 批量添加任务（用于AI拆解）

**使用方式**：
```javascript
import { TaskManager } from './taskManager.js';

// 检查是否可以添加任务
const canAdd = TaskManager.canAddTask(taskList);
if (!canAdd.ok) {
  console.log(canAdd.message);
}

// 创建并添加任务
const task = TaskManager.createTask('任务名', true);
const newList = TaskManager.addTaskToList(taskList, task);
```

### 3. `rewardSystem.js` - 奖励系统
**作用**：处理经验、游戏币、升级等奖励逻辑

**主要功能**：
- `completeTask()` - 完成任务并给予奖励
- `calculateLevelUpReward()` - 计算升级奖励的游戏币
- `generateRewardInfo()` - 生成奖励提示信息

**使用方式**：
```javascript
import { RewardSystem } from './rewardSystem.js';

// 完成任务并获取奖励
const rewardResult = RewardSystem.completeTask(isUrgent);

// 生成奖励提示信息
const rewardInfo = RewardSystem.generateRewardInfo(rewardResult, isUrgent);
```

### 4. `dataValidator.js` - 数据验证
**作用**：统一处理数据格式验证

**主要功能**：
- `validateTask()` - 验证任务数据
- `validateTaskList()` - 验证任务列表
- `normalizeTask()` - 清理和规范化任务数据
- `normalizeTaskList()` - 清理和规范化任务列表

**使用方式**：
```javascript
import { validateTask, normalizeTask } from './dataValidator.js';

const validation = validateTask(task);
if (!validation.ok) {
  console.log(validation.message);
}

const normalized = normalizeTask(task);
```

### 5. `progressCalculator.js` - 进度计算
**作用**：处理任务完成进度相关的计算

**主要功能**：
- `calculate()` - 计算任务完成进度
- `getPendingCount()` - 获取未完成的任务数量
- `getFinishedCount()` - 获取已完成的任务数量
- `getCompletionMessage()` - 获取任务完成消息

**使用方式**：
```javascript
import { ProgressCalculator } from './progressCalculator.js';

const progress = ProgressCalculator.calculate(taskList);
// { finishedCount, totalCount, percent }
```

### 6. `db.js` - 数据访问层
**作用**：统一的数据存储和访问接口

**主要功能**：
- 任务列表的增删改查
- 英雄数据的获取和保存
- 用户信息管理（VIP、游戏币、AI使用次数）
- 好友列表管理
- 排行榜数据获取

**已更新**：使用 `CONFIG.STORAGE_KEYS` 统一管理存储Key

## 模块化优势

1. **可维护性**：每个模块职责单一，修改时影响范围小
2. **可测试性**：模块独立，便于单元测试
3. **可复用性**：模块可在不同页面复用
4. **可扩展性**：新增功能只需添加新模块或扩展现有模块
5. **配置集中**：所有配置集中在 `config.js`，修改方便

## 使用示例

### 在页面中使用模块

```javascript
// 导入需要的模块
import * as db from '../../utils/db.js';
import { TaskManager } from '../../utils/taskManager.js';
import { RewardSystem } from '../../utils/rewardSystem.js';
import { ProgressCalculator } from '../../utils/progressCalculator.js';
import { CONFIG } from '../../utils/config.js';

Page({
  data: {
    todoList: []
  },
  
  onShow() {
    const list = db.getTodoList();
    this.setData({ todoList: list });
    this.calculateProgress();
  },
  
  calculateProgress() {
    const progress = ProgressCalculator.calculate(this.data.todoList);
    this.setData({
      finishedCount: progress.finishedCount,
      percent: progress.percent
    });
  },
  
  addTodo() {
    const canAdd = TaskManager.canAddTask(this.data.todoList);
    if (!canAdd.ok) {
      wx.showModal({ title: '提示', content: canAdd.message });
      return;
    }
    
    const task = TaskManager.createTask('任务名', false);
    const newList = TaskManager.addTaskToList(this.data.todoList, task);
    
    this.setData({ todoList: newList });
    db.saveTodoList(newList);
  }
});
```

## 注意事项

1. **配置修改**：修改配置时只需修改 `config.js`，所有使用该配置的地方会自动更新
2. **模块依赖**：模块之间应尽量减少依赖，保持独立性
3. **向后兼容**：修改模块接口时需考虑向后兼容性
4. **错误处理**：模块内部应做好错误处理，避免影响其他模块

