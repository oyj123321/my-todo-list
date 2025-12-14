// utils/db.js - 数据访问层（任务列表和英雄数据）

import { CONFIG } from './config.js';
import { UserService } from './userService.js';

/**
 * 任务列表相关
 */
export function getTodoList() {
  const list = wx.getStorageSync(CONFIG.STORAGE_KEYS.TODO_LIST);
  if (Array.isArray(list)) {
    return list;
  }
  return [];
}

export function saveTodoList(list) {
  wx.setStorageSync(CONFIG.STORAGE_KEYS.TODO_LIST, list);
}

/**
 * 英雄数据相关
 */
export function getHeroStats() {
  return wx.getStorageSync(CONFIG.STORAGE_KEYS.HERO_STATS) || { level: 1, exp: 0 };
}

export function saveHeroStats(stats) {
  wx.setStorageSync(CONFIG.STORAGE_KEYS.HERO_STATS, stats);
}

/**
 * 增加经验值并处理升级逻辑
 * @param {boolean} isUrgent - 是否紧急任务
 * @returns {Object} { stats, gain, levelUp, coinGain }
 */
export function addExp(isUrgent) {
  let stats = getHeroStats();
  const gain = isUrgent ? CONFIG.EXP.URGENT : CONFIG.EXP.NORMAL;
  stats.exp += gain;

  const need = stats.level * CONFIG.EXP.PER_LEVEL;
  let levelUp = false;
  let newLevel = stats.level;

  if (stats.exp >= need) {
    stats.exp -= need;
    stats.level += 1;
    newLevel = stats.level;
    levelUp = true;
    
    // 升级奖励游戏币（使用配置）
    const coinReward = (newLevel - 1) * CONFIG.COINS.LEVEL_UP_INCREMENT + CONFIG.COINS.LEVEL_UP_BASE;
    UserService.addCoins(coinReward);
    
    // 检查是否达到指定等级，自动获得永久VIP
    if (newLevel >= CONFIG.AI.VIP_LEVEL) {
      const userInfo = UserService.getUserInfo();
      if (!userInfo.isVipPermanent) {
        UserService.setVip(true, true); // 永久VIP
        wx.showModal({
          title: '🎉 恭喜升级！',
          content: `达到Lv.${newLevel}，自动获得永久VIP会员！`,
          showCancel: false
        });
      }
    }
  }

  saveHeroStats(stats);

  // 完成任务奖励游戏币（使用配置）
  const coinGain = isUrgent ? CONFIG.COINS.URGENT : CONFIG.COINS.NORMAL;
  UserService.addCoins(coinGain);

  return { stats, gain, levelUp, coinGain };
}

// ===== 向后兼容导出（已迁移到其他模块） =====
// 这些函数保留是为了向后兼容，内部调用新的服务模块
// 建议新代码直接使用 UserService 和 RankService

import { UserService } from './userService.js';
import { RankService } from './rankService.js';

// 用户信息相关（向后兼容）
export function getUserInfo() {
  return UserService.getUserInfo();
}

export function saveUserInfo(info) {
  UserService.saveUserInfo(info);
}

export function checkVipStatus() {
  return UserService.checkVipStatus();
}

export function isVip() {
  return UserService.isVip();
}

export function setVip(isVip, isPermanent = false, days = 0) {
  return UserService.setVip(isVip, isPermanent, days);
}

// 游戏币相关（向后兼容）
export function getCoins() {
  return UserService.getCoins();
}

export function addCoins(amount) {
  return UserService.addCoins(amount);
}

export function spendCoins(amount) {
  return UserService.spendCoins(amount);
}

// AI使用相关（向后兼容）
export function getAIUsageCount() {
  return UserService.getAIUsageCount();
}

export function recordAIUsage() {
  return UserService.recordAIUsage();
}

export function checkAIPermission() {
  return UserService.checkAIPermission();
}

// 排行榜和好友相关（向后兼容）
export function getRankList() {
  return RankService.getRankList();
}

export function getFriends() {
  return RankService.getFriends();
}

export function saveFriends(list) {
  RankService.saveFriends(list);
}

export function addFriendByUid(uid) {
  return RankService.addFriendByUid(uid);
}

export function removeFriend(uid) {
  return RankService.removeFriend(uid);
}

export function getFriendRankList() {
  return RankService.getFriendRankList();
}

// ---- 云端预留示例 ----
// 
// ===== 排行榜 & 好友（云端版） =====
// export async function getRankListCloud() {
//   const db = wx.cloud.database();
//   const res = await db.collection('users')
//     .orderBy('level', 'desc')
//     .orderBy('exp', 'desc')
//     .get();
//   return res.data;
// }
//
// export async function addFriendCloud(uid) {
//   // 根据业务自行实现写入好友关系
// }
//
// ===== 用户信息 & VIP & 游戏币（云端版） =====
// 
// 获取当前用户的 openid（需要在云函数中调用）
// async function getOpenId() {
//   const res = await wx.cloud.callFunction({
//     name: 'getOpenId'
//   });
//   return res.result.openid;
// }
//
// 云端版：获取用户信息（使用 openid 判断新用户）
// export async function getUserInfoCloud() {
//   const db = wx.cloud.database();
//   const openid = await getOpenId();
//   
//   try {
//     const res = await db.collection('users').where({
//       _openid: openid
//     }).get();
//     
//     if (res.data.length === 0) {
//       // 🆕 新用户：创建用户记录并送3天VIP
//       const newUser = {
//         isVip: true,
//         isVipPermanent: false,
//         vipExpireTime: Date.now() + 3 * 24 * 60 * 60 * 1000,
//         coins: 0,
//         aiUsageCount: 0,
//         aiUsageMonth: null,
//         firstLogin: false,
//         createTime: Date.now()
//       };
//       await db.collection('users').add({ data: newUser });
//       return newUser;
//     }
//     
//     return res.data[0];
//   } catch (err) {
//     console.error('获取用户信息失败', err);
//     // 降级到本地存储
//     return getUserInfo();
//   }
// }
//
// 云端版：保存用户信息
// export async function saveUserInfoCloud(info) {
//   const db = wx.cloud.database();
//   const openid = await getOpenId();
//   
//   try {
//     await db.collection('users').where({
//       _openid: openid
//     }).update({
//       data: info
//     });
//   } catch (err) {
//     console.error('保存用户信息失败', err);
//     // 降级到本地存储
//     saveUserInfo(info);
//   }
// }
//
// 云端版：检查VIP状态
// export async function checkVipStatusCloud() {
//   const info = await getUserInfoCloud();
//   if (info.isVipPermanent) {
//     return { isVip: true, isPermanent: true, expireTime: null };
//   }
//   if (info.isVip && info.vipExpireTime) {
//     const now = Date.now();
//     if (now < info.vipExpireTime) {
//       return { isVip: true, isPermanent: false, expireTime: info.vipExpireTime };
//     } else {
//       // VIP已过期，更新数据库
//       await saveUserInfoCloud({ ...info, isVip: false, vipExpireTime: null });
//       return { isVip: false, isPermanent: false, expireTime: null };
//     }
//   }
//   return { isVip: false, isPermanent: false, expireTime: null };
// }
//
// 云端版：增加游戏币
// export async function addCoinsCloud(amount) {
//   const info = await getUserInfoCloud();
//   const newCoins = (info.coins || 0) + amount;
//   await saveUserInfoCloud({ ...info, coins: newCoins });
//   return newCoins;
// }
//
// 云端版：消费游戏币
// export async function spendCoinsCloud(amount) {
//   const info = await getUserInfoCloud();
//   if ((info.coins || 0) < amount) {
//     return { ok: false, message: '游戏币不足' };
//   }
//   const newCoins = info.coins - amount;
//   await saveUserInfoCloud({ ...info, coins: newCoins });
//   return { ok: true, coins: newCoins };
// }
//
// 云端版：设置VIP
// export async function setVipCloud(isVip, isPermanent = false, days = 0) {
//   const info = await getUserInfoCloud();
//   const updateData = { ...info, isVip };
//   if (isPermanent) {
//     updateData.isVipPermanent = true;
//     updateData.vipExpireTime = null;
//   } else if (isVip && days > 0) {
//     updateData.vipExpireTime = Date.now() + days * 24 * 60 * 60 * 1000;
//   } else if (!isVip) {
//     updateData.vipExpireTime = null;
//   }
//   await saveUserInfoCloud(updateData);
//   return updateData;
// }
//
// 云端版：记录AI使用次数
// export async function recordAIUsageCloud() {
//   const info = await getUserInfoCloud();
//   const currentMonth = getCurrentMonth();
//   
//   if (info.aiUsageMonth !== currentMonth) {
//     info.aiUsageCount = 0;
//     info.aiUsageMonth = currentMonth;
//   }
//   
//   info.aiUsageCount = (info.aiUsageCount || 0) + 1;
//   await saveUserInfoCloud(info);
//   return info.aiUsageCount;
// }
//
// 云端版：检查AI权限
// export async function checkAIPermissionCloud() {
//   const vipStatus = await checkVipStatusCloud();
//   const info = await getUserInfoCloud();
//   const usageCount = info.aiUsageCount || 0;
//   const freeLimit = 5;
//   const aiCost = 10;
//   
//   if (vipStatus.isVip) {
//     return { ok: true, method: 'vip', cost: 0, remaining: '无限' };
//   }
//   
//   if (usageCount < freeLimit) {
//     return { ok: true, method: 'free', cost: 0, remaining: freeLimit - usageCount };
//   }
//   
//   const coins = info.coins || 0;
//   if (coins >= aiCost) {
//     return { ok: true, method: 'coins', cost: aiCost, remaining: 0 };
//   }
//   
//   return { ok: false, message: `本月免费次数已用完（${freeLimit}次），需要VIP或${aiCost}游戏币` };
// }
//
// ===== 游戏币充值（云端版，需要微信支付） =====
// 
// 云端版：创建充值订单并发起支付
// export async function createRechargeOrder(amount, coins, bonus = 0) {
//   try {
//     const res = await wx.cloud.callFunction({
//       name: 'createPayment',
//       data: {
//         amount: amount * 100, // 转换为分（微信支付单位）
//         coins: coins + bonus,
//         type: 'recharge',
//         description: `充值${amount}元，获得${coins + bonus}游戏币`
//       }
//     });
//     
//     if (res.result.code === 0) {
//       return {
//         ok: true,
//         payment: res.result.payment // 支付参数
//       };
//     } else {
//       return { ok: false, message: res.result.message || '创建订单失败' };
//     }
//   } catch (err) {
//     console.error('创建充值订单失败', err);
//     return { ok: false, message: '网络异常，请重试' };
//   }
// }
//
// 云端版：支付成功后增加游戏币（由云函数支付回调自动调用）
// export async function addCoinsAfterPayment(orderId) {
//   try {
//     const res = await wx.cloud.callFunction({
//       name: 'confirmPayment',
//       data: { orderId }
//     });
//     
//     if (res.result.code === 0) {
//       const totalCoins = res.result.coins;
//       // 更新本地游戏币（从云端同步）
//       const info = await getUserInfoCloud();
//       await saveUserInfoCloud({ ...info, coins: (info.coins || 0) + totalCoins });
//       return { ok: true, coins: totalCoins };
//     } else {
//       return { ok: false, message: res.result.message };
//     }
//   } catch (err) {
//     console.error('确认支付失败', err);
//     return { ok: false, message: '确认支付异常' };
//   }
// }
//
// ===== 云函数 createPayment 示例代码 =====
// // cloud/functions/createPayment/index.js
// const cloud = require('wx-server-sdk');
// cloud.init();
// 
// exports.main = async (event, context) => {
//   const { amount, coins, type, description } = event;
//   const wxContext = cloud.getWXContext();
//   const openid = wxContext.OPENID;
//   
//   // 1. 创建订单记录到数据库
//   const db = cloud.database();
//   const orderRes = await db.collection('orders').add({
//     data: {
//       _openid: openid,
//       amount: amount,
//       coins: coins,
//       type: type,
//       description: description,
//       status: 'pending',
//       createTime: Date.now()
//     }
//   });
//   
//   // 2. 调用微信支付统一下单API（需要配置商户号和密钥）
//   // 这里需要调用微信支付API，返回支付参数
//   // 具体实现需要根据你的支付配置
//   
//   return {
//     code: 0,
//     orderId: orderRes._id,
//     payment: {
//       timeStamp: '',
//       nonceStr: '',
//       package: '',
//       signType: 'RSA',
//       paySign: ''
//     }
//   };
// };
//
// ===== 云函数支付回调示例 =====
// // cloud/functions/paymentCallback/index.js
// // 当用户支付成功后，微信会调用这个云函数
// exports.main = async (event, context) => {
//   const db = cloud.database();
//   const { orderId, transactionId } = event;
//   
//   // 1. 查询订单
//   const order = await db.collection('orders').doc(orderId).get();
//   
//   // 2. 更新订单状态
//   await db.collection('orders').doc(orderId).update({
//     data: {
//       status: 'paid',
//       transactionId: transactionId,
//       payTime: Date.now()
//     }
//   });
//   
//   // 3. 增加用户游戏币
//   await db.collection('users').where({
//     _openid: order.data._openid
//   }).update({
//     data: {
//       coins: db.command.inc(order.data.coins)
//     }
//   });
//   
//   return { code: 0, message: 'success' };
// };
//
// ===== 使用说明 =====
// 1. 在 app.js 中初始化云开发：wx.cloud.init()
// 2. 创建云函数 getOpenId（返回当前用户的 openid）
// 3. 创建云数据库集合 users（字段：_openid, isVip, isVipPermanent, vipExpireTime, coins, aiUsageCount, aiUsageMonth, firstLogin）
// 4. 创建云数据库集合 orders（字段：_openid, amount, coins, type, status, createTime, payTime, transactionId）
// 5. 创建云函数 createPayment（创建支付订单，调用微信支付API）
// 6. 配置微信支付回调地址（指向 paymentCallback 云函数）
// 7. 将上述函数取消注释，替换本地版本
// 8. 前端调用保持不变，只需替换 import 的函数名即可
// 9. 注意：需要申请微信支付商户号并配置相关参数