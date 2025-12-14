// utils/rewardSystem.js - 奖励系统模块

import * as db from './db.js';
import { CONFIG } from './config.js';

/**
 * 奖励系统类
 * 处理经验、游戏币、升级等奖励逻辑
 */
export class RewardSystem {
  /**
   * 完成任务并给予奖励
   * @param {boolean} isUrgent - 是否紧急任务
   * @returns {Object} 奖励结果
   */
  static completeTask(isUrgent) {
    const result = db.addExp(isUrgent);
    
    // 构建奖励信息
    const rewardInfo = {
      exp: result.gain,
      coins: result.coinGain,
      levelUp: result.levelUp,
      newLevel: result.levelUp ? result.stats.level : null,
      levelUpCoins: null
    };
    
    // 如果升级了，计算升级奖励
    if (result.levelUp) {
      const levelUpReward = this.calculateLevelUpReward(result.stats.level);
      rewardInfo.levelUpCoins = levelUpReward;
    }
    
    return {
      ...result,
      rewardInfo
    };
  }
  
  /**
   * 计算升级奖励的游戏币
   * @param {number} level - 新等级
   * @returns {number} 奖励的游戏币数量
   */
  static calculateLevelUpReward(level) {
    return (level - 1) * CONFIG.COINS.LEVEL_UP_INCREMENT + CONFIG.COINS.LEVEL_UP_BASE;
  }
  
  /**
   * 生成奖励提示信息
   * @param {Object} rewardResult - 奖励结果
   * @param {boolean} isUrgent - 是否紧急任务
   * @returns {Object} 奖励提示信息
   */
  static generateRewardInfo(rewardResult, isUrgent) {
    const { rewardInfo } = rewardResult;
    
    if (rewardInfo.levelUp) {
      // 升级提示
      const totalCoins = rewardInfo.coins + rewardInfo.levelUpCoins;
      return {
        title: `🎉 升级到 Lv.${rewardInfo.newLevel}！`,
        rewards: [
          { icon: '⭐', text: `+${rewardInfo.exp} 经验` },
          { icon: '💰', text: `+${totalCoins} 游戏币` },
          { icon: '🎁', text: `升级奖励 +${rewardInfo.levelUpCoins} 币` }
        ]
      };
    } else {
      // 普通完成提示
      const urgentText = isUrgent ? '紧急任务' : '普通任务';
      return {
        title: `✅ ${urgentText}完成！`,
        rewards: [
          { icon: '⭐', text: `+${rewardInfo.exp} 经验` },
          { icon: '💰', text: `+${rewardInfo.coins} 游戏币` }
        ]
      };
    }
  }
}

