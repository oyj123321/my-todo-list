// 导入核心模块
import * as db from '../../utils/db.js';
import { TaskManager } from '../../utils/taskManager.js';
import { RewardSystem } from '../../utils/rewardSystem.js';
import { ProgressCalculator } from '../../utils/progressCalculator.js';
import { CONFIG } from '../../utils/config.js';

Page({
  // --- 1. 数据中心 (Model) ---
  data: {
    inputValue: '',   // 暂存输入框里的文字
    isUrgent: false,  // 【新增】暂存开关的状态（true是开，false是关）
    todoList: [],     // 存放所有任务的"档案袋"列表
    finishedCount: 0, // 完成数量
    percent: 0,       // 完成进度百分比
    showReward: false, // 是否显示奖励提示
    rewardInfo: null   // 奖励信息
  },
  
  // === 页面生命周期 ===
  onLoad: function() {
    console.log('Page onLoad');
  },
  
  onShow: function () {
    console.log('Page onShow');
    try {
      const list = db.getTodoList(); // 确保是数组，避免undefined
      
      // 无论是否有数据，都要更新页面状态（确保todoList始终是数组）
      this.setData({
        todoList: list
      });
      
      // 计算进度（空数组也会正确处理）
      this.calculateProgress(); 
    } catch (e) {
      console.error('onShow error', e);
      // 出错时至少保证列表为空，不影响页面显示
      this.setData({ todoList: [] });
    }
  },
  
  // === 进度计算（使用模块化） ===
  calculateProgress() {
    const progress = ProgressCalculator.calculate(this.data.todoList);
    this.setData({
      finishedCount: progress.finishedCount,
      percent: progress.percent
    });
  },
  // === AI拆解任务（使用模块化） ===
  askAI() {
    const goal = this.data.inputValue;
    if (!goal) {
      wx.showToast({ title: '先写个目标呀', icon: 'none' });
      return;
    }

    // 权限检查：每月5次免费，VIP无限，超出后10币/次
    const permission = db.checkAIPermission();
    if (!permission.ok) {
      wx.showModal({
        title: '使用受限',
        content: permission.message + '，是否前往商城？',
        confirmText: '去商城',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/shop/shop' });
          }
        }
      });
      return;
    }

    // 显示使用提示
    let usageTip = '';
    if (permission.method === 'vip') {
      usageTip = 'VIP用户免费使用';
    } else if (permission.method === 'free') {
      usageTip = `免费使用（本月剩余 ${permission.remaining} 次）`;
    } else if (permission.method === 'coins') {
      usageTip = `将扣除 ${permission.cost} 游戏币`;
    }
    
    if (usageTip) {
      wx.showToast({ title: usageTip, icon: 'none', duration: 1500 });
    }

    // 如果不是VIP且不是免费，扣除游戏币
    if (permission.method === 'coins') {
      const result = db.spendCoins(permission.cost);
      if (!result.ok) {
        wx.showToast({ title: result.message, icon: 'none' });
        return;
      }
    }

    wx.showLoading({ title: 'AI 思考中...', mask: true });

    // ⚠️⚠️⚠️ 你的 DeepSeek Key
    const MY_API_KEY = "sk-7087e0ee1cd647989442f2470f737f27"; 

    const prompt = `请把目标"${goal}"拆解成2到3个一天内具体的执行步骤并且附上每一个步骤大概花费的时间（如果一天做不完，提示明天大概的任务）。
    要求：
    1. 直接返回一个 JSON 字符串数组。
    2. 不要包含任何 markdown 标记或其他解释性文字。
    3. 格式示例：["步骤1", "步骤2", "步骤3"]`;

    wx.request({
      url: 'https://api.deepseek.com/chat/completions',
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MY_API_KEY}` 
      },
      data: {
        model: "deepseek-chat", 
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7
      },
      success: (res) => {
        if (res.statusCode !== 200) {
          wx.hideLoading();
          wx.showModal({
            title: '请求失败',
            content: `错误代码：${res.statusCode}`,
            showCancel: false
          });
          return;
        }

        try {
          const aiText = res.data.choices[0].message.content;
          const newTasksNames = JSON.parse(aiText);

          // 使用 TaskManager 批量添加任务
          const result = TaskManager.batchAddTasks(this.data.todoList, newTasksNames);
          
          if (result.message) {
            wx.hideLoading();
            wx.showModal({
              title: '任务数量已达上限',
              content: result.message,
              showCancel: false,
              confirmText: '知道了'
            });
            return;
          }
          
          // 如果有部分任务被跳过，提示用户
          if (result.skippedCount > 0) {
            wx.showToast({
              title: result.message || `今日剩余额度不足，已添加${result.addedCount}个`,
              icon: 'none',
              duration: 2000
            });
          }

          // 更新屏幕
          this.setData({
            todoList: result.newList,
            inputValue: ''
          });

          // 保存到本地缓存
          db.saveTodoList(result.newList);

          // 记录AI使用次数
          db.recordAIUsage();

          wx.showToast({ title: '拆解并存档完成！', icon: 'success' });

        } catch (error) {
          console.error("解析失败", error);
          wx.showToast({ title: 'AI 没听懂，重试一下', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error("网络错误", err);
        wx.showToast({ title: '网络开小差了', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
    this.calculateProgress();
  },
  // --- 2. 监听输入框 (View -> Logic) ---
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
    this.calculateProgress();
  },

  // --- 3. 【新增】监听紧急开关 (View -> Logic) ---
  // 当你在界面上拨动开关，这个函数就会被触发
  onSwitchChange(e) {
    // e.detail.value 会告诉你开关现在是 true 还是 false
    console.log("开关状态变了：", e.detail.value); 
    
    this.setData({
      isUrgent: e.detail.value
    });
    this.calculateProgress();
  },

  // === 添加任务（使用模块化） ===
  addTodo() {
    const content = this.data.inputValue;
    const isUrgent = this.data.isUrgent;

    // 校验：如果用户啥都没写，就直接结束
    if (!content) {
      return; 
    }

    // 使用 TaskManager 检查是否可以添加任务
    const canAdd = TaskManager.canAddTask(this.data.todoList);
    if (!canAdd.ok) {
      wx.showModal({
        title: '任务数量已达上限',
        content: canAdd.message,
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }

    // 使用 TaskManager 创建任务
    const newTask = TaskManager.createTask(content, isUrgent);
    
    // 使用 TaskManager 添加任务到列表
    const newList = TaskManager.addTaskToList(this.data.todoList, newTask);

    // 更新界面
    this.setData({
      todoList: newList,
      inputValue: '',
      isUrgent: false
    });
    
    // 保存到本地缓存
    db.saveTodoList(newList);
    this.calculateProgress();
  },



  // === 删除任务（使用模块化） ===
  deleteTodo(e) {
    const index = e.currentTarget.dataset.index;
    
    wx.showModal({
      title: '提示',
      content: '确定要删除这条吗？',
      success: (res) => {
        if (res.confirm) {
          // 使用 TaskManager 删除任务
          const newList = TaskManager.deleteTask(this.data.todoList, index);

          this.setData({
            todoList: newList
          });

          // 保存到本地缓存
          db.saveTodoList(newList);
          this.calculateProgress();
        }
      }
    });
  },



  // === 切换任务完成状态（使用模块化） ===
  toggleTodo(e) {
    const index = e.currentTarget.dataset.index;
    
    try {
      // 使用 TaskManager 切换任务状态
      const { newList, isFirstComplete, task } = TaskManager.toggleTask(
        this.data.todoList, 
        index
      );
      
      // 如果是第一次完成，给予奖励
      if (isFirstComplete) {
        // 标记任务已获得奖励
        TaskManager.markTaskRewarded(task);
        
        // 使用 RewardSystem 处理奖励
        const rewardResult = RewardSystem.completeTask(task.isUrgent);
        
        // 生成奖励提示信息
        const rewardInfo = RewardSystem.generateRewardInfo(rewardResult, task.isUrgent);
        
        // 显示奖励提示
        this.showRewardToast(rewardInfo);
      }
      
      // 更新界面
      this.setData({
        todoList: newList
      });
      
      // 保存到本地缓存
      db.saveTodoList(newList);
      this.calculateProgress();
      
    } catch (error) {
      console.error('切换任务状态失败:', error);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

// ... 前面是 toggleTodo ...

  // 跳转到个人中心
  goToMine() {
    wx.navigateTo({
      url: '/pages/mine',
    })
  },

  // 跳转到排行榜
  goRank() {
    wx.navigateTo({
      url: '/pages/rank/rank',
    })
  },

  // === 显示奖励提示 ===
  showRewardToast(rewardInfo) {
    this.setData({
      rewardInfo: rewardInfo,
      showReward: true
    });
    
    // 3秒后自动隐藏
    setTimeout(() => {
      this.setData({
        showReward: false
      });
      // 延迟清除数据，等待动画完成
      setTimeout(() => {
        this.setData({
          rewardInfo: null
        });
      }, 300);
    }, 500);
  },
  
  // === 导航函数 ===
  goToMine() {
    wx.navigateTo({
      url: '/pages/mine',
    });
  },

  goRank() {
    wx.navigateTo({
      url: '/pages/rank/rank',
    });
  }
})