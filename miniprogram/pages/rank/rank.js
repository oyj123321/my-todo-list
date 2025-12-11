import * as db from '../../utils/db.js';

Page({
  data: {
    rankList: []
  },
  onShow() {
    const list = db.getRankList();
    this.setData({ rankList: list });
  }
});

