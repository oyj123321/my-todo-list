import * as db from '../utils/db.js';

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
    const total = todoList.length;
    const pending = todoList.filter(item => !item.completed).length;
    const todoMessage = pending === 0 ? '恭喜你完成所有待办任务！' : `还有 ${pending} 个未完成`;
    
    // 2. 算出当前升级需要多少经验 (等级 * 100)
    const maxExp = stats.level * 100;

    // 3. 🆕 读取用户信息（VIP和游戏币）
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

    // 4. 更新数据到界面
    this.setData({
      hero: {
        level: stats.level,
        exp: stats.exp,
        maxExp: maxExp,
        // 算一下百分比，用来画进度条 (例如 50%)
        percent: Math.round((stats.exp / maxExp) * 100)
      },
      todoMessage,
      pendingCount: pending,
      totalCount: total,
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