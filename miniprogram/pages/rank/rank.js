import * as db from '../../utils/db.js';

Page({
  data: {
    rankList: [],
    tab: 'global' // global | friends
  },
  onShow() {
    this.loadData(this.data.tab);
  },
  loadData(tab) {
    let list = [];
    if (tab === 'friends') {
      list = db.getFriendRankList();
    } else {
      list = db.getRankList();
    }
    this.setData({ rankList: list, tab });
  },
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.tab) return;
    this.loadData(tab);
  },
  goFriends() {
    wx.navigateTo({ url: '/pages/friends/friends' });
  }
});

