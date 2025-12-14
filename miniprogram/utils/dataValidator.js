// utils/dataValidator.js - 数据验证模块

import { CONFIG } from './config.js';

/**
 * 数据验证类
 * 统一处理数据格式验证
 */
export class DataValidator {
  /**
   * 验证任务数据
   * @param {Object} task - 任务对象
   * @returns {Object} { ok: boolean, message: string }
   */
  static validateTask(task) {
    // 检查任务名
    if (!task.name) {
      return { ok: false, message: '任务名不能为空' };
    }
    
    if (typeof task.name !== 'string') {
      return { ok: false, message: '任务名必须是字符串' };
    }
    
    const trimmedName = task.name.trim();
    if (trimmedName.length === 0) {
      return { ok: false, message: '任务名不能为空' };
    }
    
    if (trimmedName.length > CONFIG.MAX_TASK_NAME_LENGTH) {
      return { 
        ok: false, 
        message: `任务名不能超过 ${CONFIG.MAX_TASK_NAME_LENGTH} 个字符` 
      };
    }
    
    return { ok: true };
  }
  
  /**
   * 验证任务列表
   * @param {Array} taskList - 任务列表
   * @returns {Object} { ok: boolean, message: string }
   */
  static validateTaskList(taskList) {
    if (!Array.isArray(taskList)) {
      return { ok: false, message: '任务列表必须是数组' };
    }
    
    // 验证每个任务
    for (let i = 0; i < taskList.length; i++) {
      const validation = this.validateTask(taskList[i]);
      if (!validation.ok) {
        return { 
          ok: false, 
          message: `任务 ${i + 1} 验证失败：${validation.message}` 
        };
      }
    }
    
    return { ok: true };
  }
  
  /**
   * 清理和规范化任务数据
   * @param {Object} task - 任务对象
   * @returns {Object} 规范化后的任务对象
   */
  static normalizeTask(task) {
    return {
      name: (task.name || '').trim(),
      completed: task.completed || false,
      isUrgent: task.isUrgent || false,
      createTime: task.createTime || Date.now(),
      hasRewarded: task.hasRewarded || false,
      rewardedTime: task.rewardedTime || 0
    };
  }
  
  /**
   * 清理和规范化任务列表
   * @param {Array} taskList - 任务列表
   * @returns {Array} 规范化后的任务列表
   */
  static normalizeTaskList(taskList) {
    if (!Array.isArray(taskList)) {
      return [];
    }
    
    return taskList.map(task => this.normalizeTask(task));
  }
}

// 导出便捷函数
export function validateTask(task) {
  return DataValidator.validateTask(task);
}

export function normalizeTask(task) {
  return DataValidator.normalizeTask(task);
}

