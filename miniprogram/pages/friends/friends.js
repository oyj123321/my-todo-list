import * as db from '../../utils/db.js';

Page({
  data: {
    uidInput: '',
    friends: []
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    const friends = db.getFriends();
    this.setData({ friends });
  },
  onInput(e) {
    this.setData({ uidInput: e.detail.value });
  },
  addFriend() {
    const res = db.addFriendByUid(this.data.uidInput);
    if (!res.ok) {
      wx.showToast({ title: res.message || '添加失败', icon: 'none' });
      return;
    }
    wx.showToast({ title: '添加成功', icon: 'success' });
    this.setData({ friends: res.list, uidInput: '' });
  },
  removeFriend(e) {
    const uid = e.currentTarget.dataset.uid;
    wx.showModal({
      title: '确认删除',
      content: '删除后需要重新输入 UID 才能加回',
      success: (res) => {
        if (res.confirm) {
          const list = db.removeFriend(uid);
          this.setData({ friends: list });
          wx.showToast({ title: '已删除', icon: 'none' });
        }
      }
    });
  }
});

