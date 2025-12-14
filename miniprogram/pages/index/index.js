// 导入核心模块
import * as db from '../../utils/db.js';
import { TaskManager } from '../../utils/taskManager.js';
import { RewardSystem } from '../../utils/rewardSystem.js';
import { ProgressCalculator } from '../../utils/progressCalculator.js';
import { AIService } from '../../utils/aiService.js';
import { Navigation } from '../../utils/navigation.js';
import { UIHelper } from '../../utils/uiHelper.js';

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
  async askAI() {
    const goal = this.data.inputValue;
    if (!goal) {
      UIHelper.showError('先写个目标呀');
      return;
    }

    // 权限检查
    const permission = AIService.checkPermission();
    if (!permission.ok) {
      const confirmed = await UIHelper.showConfirm({
        title: '使用受限',
        content: permission.message + '，是否前往商城？',
        confirmText: '去商城',
        cancelText: '取消'
      });
      if (confirmed) {
        Navigation.goToShop();
      }
      return;
    }

    // 显示使用提示
    const usageTip = AIService.getUsageTip(permission);
    if (usageTip) {
      UIHelper.showError(usageTip, 1500);
    }

    // 扣除费用
    const deductResult = AIService.deductCost(permission);
    if (!deductResult.ok) {
      UIHelper.showError(deductResult.message);
      return;
    }

    // 调用AI服务
    UIHelper.showLoading('AI 思考中...');
    
    try {
      const aiResult = await AIService.decomposeTask(goal);
      UIHelper.hideLoading();

      if (!aiResult.ok) {
        if (aiResult.message.includes('错误代码')) {
          wx.showModal({
            title: '请求失败',
            content: aiResult.message,
            showCancel: false
          });
        } else {
          UIHelper.showError(aiResult.message);
        }
        return;
      }

      // 处理AI返回的任务
      const result = AIService.processDecomposedTasks(this.data.todoList, aiResult.tasks);

      if (result.message) {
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
        UIHelper.showError(
          result.message || `今日剩余额度不足，已添加${result.addedCount}个`,
          2000
        );
      }

      // 更新屏幕
      this.setData({
        todoList: result.newList,
        inputValue: ''
      });

      // 保存到本地缓存
      db.saveTodoList(result.newList);

      UIHelper.showSuccess('拆解并存档完成！');
      this.calculateProgress();

    } catch (error) {
      UIHelper.hideLoading();
      console.error("AI拆解失败", error);
      UIHelper.showError('AI 没听懂，重试一下');
    }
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
        UIHelper.showRewardToast(this, rewardInfo);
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

  // === 导航函数 ===
  goToMine() {
    Navigation.goToMine();
  },

  goRank() {
    Navigation.goRank();
  }
})