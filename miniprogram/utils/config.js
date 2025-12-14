// utils/config.js - 应用配置常量

/**
 * 应用配置
 * 集中管理所有配置项，方便修改和维护
 */
export const CONFIG = {
  // 任务限制
  MAX_TASKS_PER_DAY: 20,           // 每天最多任务数
  MAX_TASK_NAME_LENGTH: 100,       // 任务名最大长度
  
  // 经验奖励
  EXP: {
    URGENT: 20,    // 紧急任务经验
    NORMAL: 10,    // 普通任务经验
    PER_LEVEL: 100 // 每级所需经验值（等级 * PER_LEVEL）
  },
  
  // 游戏币奖励
  COINS: {
    URGENT: 5,     // 紧急任务游戏币
    NORMAL: 3,     // 普通任务游戏币
    LEVEL_UP_BASE: 10,  // 升级基础奖励
    LEVEL_UP_INCREMENT: 10  // 每级递增奖励
  },
  
  // AI功能配置
  AI: {
    FREE_LIMIT: 5,      // 每月免费次数
    COST_PER_USE: 10,   // 每次使用费用（游戏币）
    VIP_LEVEL: 10       // 达到此等级自动获得永久VIP
  },
  
  // VIP配置
  VIP: {
    PERMANENT_PRICE: 150,    // 永久VIP价格（游戏币）
    MONTHLY_PRICE: 50,       // 30天VIP价格（游戏币）
    MONTHLY_DAYS: 30,        // 月度VIP天数
    NEW_USER_DAYS: 3         // 新用户赠送VIP天数
  },
  
  // 充值配置
  RECHARGE: {
    RATE: 1,  // 1元 = 1游戏币
    BONUS: {  // 充值赠送
      50: 5,   // 充值50元送5币
      100: 15, // 充值100元送15币
      200: 40  // 充值200元送40币
    }
  },
  
  // 存储Key
  STORAGE_KEYS: {
    TODO_LIST: 'myTodo',
    HERO_STATS: 'hero_stats',
    USER_INFO: 'user_info',
    FRIENDS_LIST: 'friends_list'
  }
};

