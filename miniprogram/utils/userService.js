// utils/userService.js - 用户服务模块

import { CONFIG } from './config.js';

/**
 * 用户服务类
 * 处理用户信息、VIP、游戏币、AI使用等所有用户相关功能
 */
export class UserService {
  /**
   * 获取用户信息
   * @returns {Object} 用户信息对象
   */
  static getUserInfo() {
    const defaultInfo = {
      isVip: false,
      isVipPermanent: false,
      vipExpireTime: null,
      coins: 0,
      aiUsageCount: 0,
      aiUsageMonth: null,
      firstLogin: true
    };
    
    const stored = wx.getStorageSync(CONFIG.STORAGE_KEYS.USER_INFO);
    
    // 判断是否是新用户：没有存储数据（第一次使用小程序）
    if (!stored) {
      // 新用户：送VIP体验
      defaultInfo.isVip = true;
      defaultInfo.vipExpireTime = Date.now() + CONFIG.VIP.NEW_USER_DAYS * 24 * 60 * 60 * 1000;
      defaultInfo.firstLogin = false;
      UserService.saveUserInfo(defaultInfo);
      return defaultInfo;
    }
    
    // 已有数据，合并返回
    return { ...defaultInfo, ...stored };
  }

  /**
   * 保存用户信息
   * @param {Object} info - 用户信息对象
   */
  static saveUserInfo(info) {
    wx.setStorageSync(CONFIG.STORAGE_KEYS.USER_INFO, info);
  }

  /**
   * 检查VIP状态（包括到期时间）
   * @returns {Object} { isVip: boolean, isPermanent: boolean, expireTime: number|null }
   */
  static checkVipStatus() {
    const info = this.getUserInfo();
    
    if (info.isVipPermanent) {
      return { isVip: true, isPermanent: true, expireTime: null };
    }
    
    if (info.isVip && info.vipExpireTime) {
      const now = Date.now();
      if (now < info.vipExpireTime) {
        return { isVip: true, isPermanent: false, expireTime: info.vipExpireTime };
      } else {
        // VIP已过期
        info.isVip = false;
        info.vipExpireTime = null;
        this.saveUserInfo(info);
        return { isVip: false, isPermanent: false, expireTime: null };
      }
    }
    
    return { isVip: false, isPermanent: false, expireTime: null };
  }

  /**
   * 判断是否是VIP
   * @returns {boolean}
   */
  static isVip() {
    return this.checkVipStatus().isVip;
  }

  /**
   * 设置VIP状态
   * @param {boolean} isVip - 是否VIP
   * @param {boolean} isPermanent - 是否永久VIP
   * @param {number} days - 天数（非永久VIP时使用）
   * @returns {Object} 更新后的用户信息
   */
  static setVip(isVip, isPermanent = false, days = 0) {
    const info = this.getUserInfo();
    info.isVip = isVip;
    
    if (isPermanent) {
      info.isVipPermanent = true;
      info.vipExpireTime = null;
    } else if (isVip && days > 0) {
      info.vipExpireTime = Date.now() + days * 24 * 60 * 60 * 1000;
    } else if (!isVip) {
      info.vipExpireTime = null;
    }
    
    this.saveUserInfo(info);
    return info;
  }

  /**
   * 获取游戏币数量
   * @returns {number}
   */
  static getCoins() {
    return this.getUserInfo().coins || 0;
  }

  /**
   * 增加游戏币
   * @param {number} amount - 增加数量
   * @returns {number} 新的游戏币总数
   */
  static addCoins(amount) {
    const info = this.getUserInfo();
    info.coins = (info.coins || 0) + amount;
    this.saveUserInfo(info);
    return info.coins;
  }

  /**
   * 消费游戏币
   * @param {number} amount - 消费数量
   * @returns {Object} { ok: boolean, coins?: number, message?: string }
   */
  static spendCoins(amount) {
    const info = this.getUserInfo();
    if ((info.coins || 0) < amount) {
      return { ok: false, message: '游戏币不足' };
    }
    info.coins -= amount;
    this.saveUserInfo(info);
    return { ok: true, coins: info.coins };
  }

  /**
   * 获取当前月份字符串（用于AI使用次数重置）
   * @returns {string} 格式：YYYY-MM
   */
  static getCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth()}`;
  }

  /**
   * 获取AI使用次数
   * @returns {number}
   */
  static getAIUsageCount() {
    const info = this.getUserInfo();
    const currentMonth = this.getCurrentMonth();
    
    // 如果月份变了，重置次数
    if (info.aiUsageMonth !== currentMonth) {
      info.aiUsageCount = 0;
      info.aiUsageMonth = currentMonth;
      this.saveUserInfo(info);
    }
    
    return info.aiUsageCount || 0;
  }

  /**
   * 记录AI使用次数
   * @returns {number} 新的使用次数
   */
  static recordAIUsage() {
    const info = this.getUserInfo();
    const currentMonth = this.getCurrentMonth();
    
    if (info.aiUsageMonth !== currentMonth) {
      info.aiUsageCount = 0;
      info.aiUsageMonth = currentMonth;
    }
    
    info.aiUsageCount = (info.aiUsageCount || 0) + 1;
    this.saveUserInfo(info);
    return info.aiUsageCount;
  }

  /**
   * 检查AI使用权限
   * @returns {Object} { ok: boolean, method: string, cost: number, remaining: number|string, message?: string }
   */
  static checkAIPermission() {
    const vipStatus = this.checkVipStatus();
    const usageCount = this.getAIUsageCount();
    const freeLimit = CONFIG.AI.FREE_LIMIT;
    const aiCost = CONFIG.AI.COST_PER_USE;
    
    // VIP用户免费
    if (vipStatus.isVip) {
      return { ok: true, method: 'vip', cost: 0, remaining: '无限' };
    }
    
    // 普通用户：检查免费次数
    if (usageCount < freeLimit) {
      return {
        ok: true,
        method: 'free',
        cost: 0,
        remaining: freeLimit - usageCount
      };
    }
    
    // 超出免费次数，检查游戏币
    const coins = this.getCoins();
    if (coins >= aiCost) {
      return {
        ok: true,
        method: 'coins',
        cost: aiCost,
        remaining: 0
      };
    }
    
    return {
      ok: false,
      message: `本月免费次数已用完（${freeLimit}次），需要VIP或${aiCost}游戏币`
    };
  }
}

