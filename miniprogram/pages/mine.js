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
    totalCount: 0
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

    // 3. 更新数据到界面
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
      totalCount: total
    });
  },

})