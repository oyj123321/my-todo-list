// utils/progressCalculator.js - 进度计算模块

/**
 * 进度计算类
 * 处理任务完成进度相关的计算
 */
export class ProgressCalculator {
  /**
   * 计算任务完成进度
   * @param {Array} taskList - 任务列表
   * @returns {Object} { finishedCount, totalCount, percent }
   */
  static calculate(taskList) {
    const list = taskList || [];
    
    if (!Array.isArray(list) || list.length === 0) {
      return {
        finishedCount: 0,
        totalCount: 0,
        percent: 0
      };
    }
    
    // 统计完成的任务
    const finishedCount = list.filter(task => task.completed).length;
    const totalCount = list.length;
    
    // 计算百分比
    const percent = Math.round((finishedCount / totalCount) * 100);
    
    return {
      finishedCount,
      totalCount,
      percent
    };
  }
  
  /**
   * 获取未完成的任务数量
   * @param {Array} taskList - 任务列表
   * @returns {number} 未完成的任务数量
   */
  static getPendingCount(taskList) {
    const list = taskList || [];
    if (!Array.isArray(list)) return 0;
    
    return list.filter(task => !task.completed).length;
  }
  
  /**
   * 获取已完成的任务数量
   * @param {Array} taskList - 任务列表
   * @returns {number} 已完成的任务数量
   */
  static getFinishedCount(taskList) {
    const list = taskList || [];
    if (!Array.isArray(list)) return 0;
    
    return list.filter(task => task.completed).length;
  }
  
  /**
   * 获取任务完成消息
   * @param {Array} taskList - 任务列表
   * @returns {string} 完成消息
   */
  static getCompletionMessage(taskList) {
    const pending = this.getPendingCount(taskList);
    const total = (taskList || []).length;
    
    if (pending === 0 && total > 0) {
      return '恭喜你完成所有待办任务！';
    } else if (pending > 0) {
      return `还有 ${pending} 个未完成`;
    } else {
      return '还没有待办事项';
    }
  }
}

