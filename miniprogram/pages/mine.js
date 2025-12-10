Page({
  data: {
    userInfo: {},   // 用户头像等
    hero: {         // 🆕 英雄数据默认值
      level: 1,
      exp: 0,
      maxExp: 100
    }
  },

  onShow() {
    // 1. 读取英雄数据
    const stats = wx.getStorageSync('hero_stats') || { level: 1, exp: 0 };
    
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
      }
    });
  },
  
  // ... 其他获取头像的代码保留即可 ...
})