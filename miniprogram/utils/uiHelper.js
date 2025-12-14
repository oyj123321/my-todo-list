// utils/uiHelper.js - UI交互辅助工具模块

/**
 * UI交互辅助工具类
 * 统一管理Toast、Modal等UI交互逻辑
 */
export class UIHelper {
  /**
   * 显示奖励提示Toast
   * @param {Object} page - 页面实例（this）
   * @param {Object} rewardInfo - 奖励信息对象
   * @param {number} duration - 显示时长（毫秒），默认3500
   */
  static showRewardToast(page, rewardInfo, duration = 3500) {
    if (!page || !rewardInfo) {
      console.error('showRewardToast: 缺少必要参数');
      return;
    }

    page.setData({
      rewardInfo: rewardInfo,
      showReward: true
    });

    // 自动隐藏
    setTimeout(() => {
      page.setData({
        showReward: false
      });
      // 延迟清除数据，等待动画完成
      setTimeout(() => {
        page.setData({
          rewardInfo: null
        });
      }, 300);
    }, duration);
  }

  /**
   * 显示成功提示
   * @param {string} title - 提示文本
   * @param {number} duration - 显示时长（毫秒）
   */
  static showSuccess(title, duration = 1500) {
    wx.showToast({
      title: title,
      icon: 'success',
      duration: duration
    });
  }

  /**
   * 显示错误提示
   * @param {string} title - 提示文本
   * @param {number} duration - 显示时长（毫秒）
   */
  static showError(title, duration = 2000) {
    wx.showToast({
      title: title,
      icon: 'none',
      duration: duration
    });
  }

  /**
   * 显示加载中
   * @param {string} title - 提示文本
   */
  static showLoading(title = '加载中...') {
    wx.showLoading({
      title: title,
      mask: true
    });
  }

  /**
   * 隐藏加载中
   */
  static hideLoading() {
    wx.hideLoading();
  }

  /**
   * 显示确认对话框
   * @param {Object} options - 配置选项
   * @param {string} options.title - 标题
   * @param {string} options.content - 内容
   * @param {string} options.confirmText - 确认按钮文本
   * @param {string} options.cancelText - 取消按钮文本
   * @returns {Promise<boolean>} 用户是否确认
   */
  static showConfirm(options) {
    return new Promise((resolve) => {
      wx.showModal({
        title: options.title || '提示',
        content: options.content || '',
        confirmText: options.confirmText || '确定',
        cancelText: options.cancelText || '取消',
        success: (res) => {
          resolve(res.confirm);
        },
        fail: () => {
          resolve(false);
        }
      });
    });
  }
}

