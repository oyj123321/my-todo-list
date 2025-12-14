// utils/taskManager.js - 任务管理模块

import * as db from './db.js';
import { CONFIG } from './config.js';
import { validateTask } from './dataValidator.js';

/**
 * 任务管理类
 * 封装所有任务相关的操作
 */
export class TaskManager {
  /**
   * 获取今天的开始和结束时间戳
   * @returns {Object} { start, end }
   */
  static getTodayTimeRange() {
    const today = new Date();
    const start = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    ).getTime();
    const end = start + 24 * 60 * 60 * 1000;
    return { start, end };
  }
  
  /**
   * 统计今天创建的任务数量
   * @param {Array} taskList - 任务列表
   * @returns {number} 今天创建的任务数量
   */
  static countTodayTasks(taskList) {
    const { start, end } = this.getTodayTimeRange();
    
    return taskList.filter(task => {
      if (!task.createTime) return false;
      return task.createTime >= start && task.createTime < end;
    }).length;
  }
  
  /**
   * 检查是否可以添加任务
   * @param {Array} taskList - 当前任务列表
   * @returns {Object} { ok: boolean, message: string }
   */
  static canAddTask(taskList) {
    const todayCount = this.countTodayTasks(taskList);
    
    if (todayCount >= CONFIG.MAX_TASKS_PER_DAY) {
      return {
        ok: false,
        message: `每天最多只能添加 ${CONFIG.MAX_TASKS_PER_DAY} 个任务\n今天已添加 ${todayCount} 个任务\n明天再来吧！`
      };
    }
    
    return { ok: true };
  }
  
  /**
   * 创建新任务对象
   * @param {string} name - 任务名称
   * @param {boolean} isUrgent - 是否紧急
   * @returns {Object} 任务对象
   */
  static createTask(name, isUrgent = false) {
    return {
      name: name.trim(),
      completed: false,
      isUrgent: isUrgent || false,
      createTime: Date.now(),
      hasRewarded: false,
      rewardedTime: 0
    };
  }
  
  /**
   * 添加任务到列表
   * @param {Array} taskList - 当前任务列表
   * @param {Object} task - 要添加的任务
   * @returns {Array} 新的任务列表
   */
  static addTaskToList(taskList, task) {
    const newList = [...taskList]; // 创建副本
    
    // 验证任务
    const validation = validateTask(task);
    if (!validation.ok) {
      throw new Error(validation.message);
    }
    
    // 根据紧急程度决定插入位置
    if (task.isUrgent) {
      newList.unshift(task); // 紧急任务插到最前面
    } else {
      newList.push(task);    // 普通任务排到最后
    }
    
    return newList;
  }
  
  /**
   * 切换任务完成状态
   * @param {Array} taskList - 任务列表
   * @param {number} index - 任务索引
   * @returns {Object} { newList, wasCompleted, isFirstComplete }
   */
  static toggleTask(taskList, index) {
    const newList = [...taskList];
    const task = newList[index];
    
    if (!task) {
      throw new Error('任务不存在');
    }
    
    const wasCompleted = task.completed || false;
    task.completed = !task.completed;
    
    // 判断是否是第一次完成
    const isFirstComplete = task.completed && !wasCompleted && !task.hasRewarded;
    
    return {
      newList,
      wasCompleted,
      isFirstComplete,
      task
    };
  }
  
  /**
   * 标记任务已获得奖励
   * @param {Object} task - 任务对象
   */
  static markTaskRewarded(task) {
    task.hasRewarded = true;
    task.rewardedTime = Date.now();
  }
  
  /**
   * 删除任务
   * @param {Array} taskList - 任务列表
   * @param {number} index - 任务索引
   * @returns {Array} 新的任务列表
   */
  static deleteTask(taskList, index) {
    const newList = [...taskList];
    newList.splice(index, 1);
    return newList;
  }
  
  /**
   * 批量添加任务（用于AI拆解）
   * @param {Array} taskList - 当前任务列表
   * @param {Array} taskNames - 任务名称数组
   * @returns {Object} { newList, addedCount, skippedCount }
   */
  static batchAddTasks(taskList, taskNames) {
    const canAdd = this.canAddTask(taskList);
    if (!canAdd.ok) {
      return {
        newList: taskList,
        addedCount: 0,
        skippedCount: taskNames.length,
        message: canAdd.message
      };
    }
    
    const { start, end } = this.getTodayTimeRange();
    const todayCount = this.countTodayTasks(taskList);
    const remainingSlots = CONFIG.MAX_TASKS_PER_DAY - todayCount;
    
    const newList = [...taskList];
    const tasksToAdd = taskNames.slice(0, remainingSlots);
    const skippedCount = taskNames.length - tasksToAdd.length;
    
    tasksToAdd.forEach(taskName => {
      const task = this.createTask(taskName, false);
      newList.push(task);
    });
    
    return {
      newList,
      addedCount: tasksToAdd.length,
      skippedCount,
      message: skippedCount > 0 
        ? `今日剩余额度${remainingSlots}个，已添加${tasksToAdd.length}个`
        : null
    };
  }
}

