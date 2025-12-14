// utils/rankService.js - 排行榜和好友服务模块

import { CONFIG } from './config.js';

/**
 * 排行榜和好友服务类
 * 处理排行榜、好友列表等相关功能
 */
export class RankService {
  /**
   * 模拟用户数据（本地版）
   * TODO: 云端版应该从数据库查询
   */
  static mockUsers = [
    { uid: '1001', nickname: '小红', avatar: 'https://dummyimage.com/80x80/ff9800/ffffff&text=红', level: 4, exp: 10 },
    { uid: '1002', nickname: '小蓝', avatar: 'https://dummyimage.com/80x80/2196f3/ffffff&text=蓝', level: 3, exp: 50 },
    { uid: '1003', nickname: '小绿', avatar: 'https://dummyimage.com/80x80/4caf50/ffffff&text=绿', level: 5, exp: 20 }
  ];

  /**
   * 排序排行榜（按等级降序，等级相同按经验降序）
   * @param {Array} list - 用户列表
   * @returns {Array} 排序后的列表
   */
  static sortRank(list) {
    return list.sort((a, b) => {
      if (b.level !== a.level) return b.level - a.level;
      return b.exp - a.exp;
    });
  }

  /**
   * 获取当前用户信息（用于排行榜）
   * @returns {Object} 用户信息对象
   */
  static getMeWithUid() {
    // 从本地存储读取英雄数据
    const stats = wx.getStorageSync(CONFIG.STORAGE_KEYS.HERO_STATS) || { level: 1, exp: 0 };
    return {
      uid: 'me',
      nickname: '我',
      avatar: 'https://dummyimage.com/80x80/4caf50/ffffff&text=我',
      level: stats.level,
      exp: stats.exp
    };
  }

  /**
   * 获取全局排行榜（本地模拟）
   * TODO: 云端版应该使用 orderBy 查询
   * @returns {Array} 排行榜列表
   */
  static getRankList() {
    const list = [
      ...this.mockUsers.map(u => ({ ...u })),
      this.getMeWithUid()
    ];
    return this.sortRank(list);
  }

  /**
   * 获取好友列表
   * @returns {Array} 好友列表
   */
  static getFriends() {
    return wx.getStorageSync(CONFIG.STORAGE_KEYS.FRIENDS_LIST) || [];
  }

  /**
   * 保存好友列表
   * @param {Array} list - 好友列表
   */
  static saveFriends(list) {
    wx.setStorageSync(CONFIG.STORAGE_KEYS.FRIENDS_LIST, list);
  }

  /**
   * 通过UID添加好友
   * @param {string} uid - 好友UID
   * @returns {Object} { ok: boolean, list?: Array, message?: string }
   */
  static addFriendByUid(uid) {
    const trimmed = (uid || '').trim();
    
    if (!trimmed) {
      return { ok: false, message: '请输入好友 UID' };
    }
    
    const friends = this.getFriends();
    
    // 检查是否已在好友列表中
    if (friends.find(f => f.uid === trimmed)) {
      return { ok: false, message: '已在好友列表中' };
    }
    
    // 不能添加自己
    if (trimmed === 'me') {
      return { ok: false, message: '不能添加自己为好友' };
    }
    
    // 查找用户（本地模拟）
    const user = this.mockUsers.find(u => u.uid === trimmed);
    if (!user) {
      return { ok: false, message: '未找到该 UID（本地模拟）' };
    }
    
    // 添加好友
    friends.push(user);
    this.saveFriends(friends);
    return { ok: true, list: friends };
  }

  /**
   * 移除好友
   * @param {string} uid - 好友UID
   * @returns {Array} 更新后的好友列表
   */
  static removeFriend(uid) {
    const friends = this.getFriends().filter(f => f.uid !== uid);
    this.saveFriends(friends);
    return friends;
  }

  /**
   * 获取好友排行榜（好友 + 自己）
   * @returns {Array} 好友排行榜列表
   */
  static getFriendRankList() {
    const friends = this.getFriends();
    const list = [
      ...friends.map(f => ({ ...f })),
      this.getMeWithUid()
    ];
    return this.sortRank(list);
  }
}

