import * as db from '../utils/db.js';
import { ProgressCalculator } from '../utils/progressCalculator.js';
import { CONFIG } from '../utils/config.js';

Page({
  data: {
    userInfo: {},   // 用户头像等
    hero: {         // 🆕 英雄数据默认值
      level: 1,
      exp: 0,
      maxExp: 100
    },
    todoMessage: '加载中...',
    pendingCount: 0,
    totalCount: 0,
    vipStatus: { isVip: false, isPermanent: false },  // 🆕 VIP状态
    coins: 0,        // 🆕 游戏币
    aiRemaining: 0   // 🆕 AI剩余次数
  },

  onShow() {
    // 1. 读取英雄数据
    const stats = db.getHeroStats();
    const todoList = db.getTodoList();
    
    // 2. 使用 ProgressCalculator 计算任务进度
    const progress = ProgressCalculator.calculate(todoList);
    const todoMessage = ProgressCalculator.getCompletionMessage(todoList);
    
    // 3. 算出当前升级需要多少经验
    const maxExp = stats.level * CONFIG.EXP.PER_LEVEL;

    // 4. 🆕 读取用户信息（VIP和游戏币）
    const userInfo = db.getUserInfo();
    const vipStatus = db.checkVipStatus();
    const aiPermission = db.checkAIPermission();
    
    // 计算AI剩余次数
    let aiRemaining = 0;
    if (vipStatus.isVip) {
      aiRemaining = -1; // -1表示无限
    } else if (aiPermission.ok && aiPermission.method === 'free') {
      aiRemaining = aiPermission.remaining;
    } else {
      aiRemaining = 0;
    }

    // 5. 更新数据到界面
    this.setData({
      hero: {
        level: stats.level,
        exp: stats.exp,
        maxExp: maxExp,
        // 算一下百分比，用来画进度条 (例如 50%)
        percent: Math.round((stats.exp / maxExp) * 100)
      },
      todoMessage,
      pendingCount: progress.totalCount - progress.finishedCount,
      totalCount: progress.totalCount,
      vipStatus: vipStatus,
      coins: userInfo.coins || 0,
      aiRemaining: aiRemaining
    });
  },

  // 🆕 跳转到商城
  goToShop() {
    wx.navigateTo({
      url: '/pages/shop/shop'
    });
  },

})