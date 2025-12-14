// utils/aiService.js - AI服务模块

import * as db from './db.js';
import { TaskManager } from './taskManager.js';
import { UserService } from './userService.js';
import { CONFIG } from './config.js';

/**
 * AI服务类
 * 处理AI任务拆解相关的所有逻辑
 */
export class AIService {
  /**
   * DeepSeek API Key（应该从配置文件或环境变量读取）
   * TODO: 上架后应该使用云函数调用，避免暴露API Key
   */
  static API_KEY = "sk-7087e0ee1cd647989442f2470f737f27";
  static API_URL = 'https://api.deepseek.com/chat/completions';

  /**
   * 检查AI使用权限
   * @returns {Object} { ok: boolean, method: string, cost: number, remaining: number|string, message?: string }
   */
  static checkPermission() {
    return UserService.checkAIPermission();
  }

  /**
   * 生成AI拆解提示词
   * @param {string} goal - 用户目标
   * @returns {string} 提示词
   */
  static generatePrompt(goal) {
    return `请把目标"${goal}"拆解成2到3个一天内具体的执行步骤并且附上每一个步骤大概花费的时间（如果一天做不完，提示明天大概的任务）。
要求：
1. 直接返回一个 JSON 字符串数组。
2. 不要包含任何 markdown 标记或其他解释性文字。
3. 格式示例：["步骤1", "步骤2", "步骤3"]`;
  }

  /**
   * 调用AI API拆解任务
   * @param {string} goal - 用户目标
   * @returns {Promise<Object>} { ok: boolean, tasks: Array<string>, message?: string }
   */
  static async decomposeTask(goal) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: AIService.API_URL,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AIService.API_KEY}`
        },
        data: {
          model: "deepseek-chat",
          messages: [{ role: "user", content: AIService.generatePrompt(goal) }],
          temperature: 0.7
        },
        success: (res) => {
          if (res.statusCode !== 200) {
            resolve({
              ok: false,
              message: `请求失败，错误代码：${res.statusCode}`
            });
            return;
          }

          try {
            const aiText = res.data.choices[0].message.content;
            const tasks = JSON.parse(aiText);
            
            if (Array.isArray(tasks) && tasks.length > 0) {
              resolve({ ok: true, tasks });
            } else {
              resolve({ ok: false, message: 'AI返回格式不正确' });
            }
          } catch (error) {
            console.error("解析失败", error);
            resolve({ ok: false, message: 'AI 没听懂，重试一下' });
          }
        },
        fail: (err) => {
          console.error("网络错误", err);
          resolve({ ok: false, message: '网络开小差了' });
        }
      });
    });
  }

  /**
   * 处理AI拆解结果并添加到任务列表
   * @param {Array} currentTaskList - 当前任务列表
   * @param {Array} taskNames - AI返回的任务名称数组
   * @returns {Object} { newList: Array, addedCount: number, skippedCount: number, message?: string }
   */
  static processDecomposedTasks(currentTaskList, taskNames) {
    const result = TaskManager.batchAddTasks(currentTaskList, taskNames);
    
    // 记录AI使用次数
    if (result.addedCount > 0) {
      UserService.recordAIUsage();
    }
    
    return result;
  }

  /**
   * 获取使用提示文本
   * @param {Object} permission - 权限检查结果
   * @returns {string} 提示文本
   */
  static getUsageTip(permission) {
    if (permission.method === 'vip') {
      return 'VIP用户免费使用';
    } else if (permission.method === 'free') {
      return `免费使用（本月剩余 ${permission.remaining} 次）`;
    } else if (permission.method === 'coins') {
      return `将扣除 ${permission.cost} 游戏币`;
    }
    return '';
  }

  /**
   * 扣除使用费用（如果不是VIP且不是免费）
   * @param {Object} permission - 权限检查结果
   * @returns {Object} { ok: boolean, message?: string }
   */
  static deductCost(permission) {
    if (permission.method === 'coins') {
      const result = UserService.spendCoins(permission.cost);
      if (!result.ok) {
        return { ok: false, message: result.message };
      }
    }
    return { ok: true };
  }
}

