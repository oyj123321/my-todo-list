// utils/navigation.js - 页面导航工具模块

/**
 * 页面导航工具类
 * 统一管理所有页面跳转逻辑
 */
export class Navigation {
  /**
   * 跳转到个人中心
   */
  static goToMine() {
    wx.navigateTo({
      url: '/pages/mine'
    });
  }

  /**
   * 跳转到排行榜
   */
  static goRank() {
    wx.navigateTo({
      url: '/pages/rank/rank'
    });
  }

  /**
   * 跳转到商城
   */
  static goToShop() {
    wx.navigateTo({
      url: '/pages/shop/shop'
    });
  }

  /**
   * 跳转到好友页面
   */
  static goToFriends() {
    wx.navigateTo({
      url: '/pages/friends/friends'
    });
  }

  /**
   * 返回上一页
   */
  static goBack() {
    wx.navigateBack();
  }
}

