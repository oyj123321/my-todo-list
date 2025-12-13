import * as db from '../../utils/db.js';

Page({
  data: {
    userInfo: {},
    coins: 0,
    vipStatus: { isVip: false, isPermanent: false },
    products: [
      {
        id: 'vip_permanent',
        name: '永久VIP会员',
        desc: '永久解锁AI拆解等高级功能',
        price: 150,
        type: 'vip_permanent',
        icon: '👑',
        days: '永久'
      },
      {
        id: 'vip_30days',
        name: 'VIP会员（30天）',
        desc: '30天VIP会员，享受高级功能',
        price: 50,
        type: 'vip_30days',
        icon: '⭐',
        days: 30
      }
    ],
    // 🆕 充值选项（1元=1游戏币）
    rechargeOptions: [
      { amount: 10, coins: 10, bonus: 0, desc: '10元充值' },
      { amount: 50, coins: 50, bonus: 5, desc: '50元充值，送5币' },
      { amount: 100, coins: 100, bonus: 15, desc: '100元充值，送15币' },
      { amount: 200, coins: 200, bonus: 40, desc: '200元充值，送40币' }
    ]
  },

  onShow() {
    const info = db.getUserInfo();
    const vipStatus = db.checkVipStatus();
    this.setData({
      coins: info.coins || 0,
      vipStatus: vipStatus
    });
  },

  // 购买商品
  buyProduct(e) {
    const product = e.currentTarget.dataset.product;
    
    if (product.type === 'vip_permanent' || product.type === 'vip_30days') {
      // 购买VIP
      if (this.data.vipStatus.isPermanent) {
        wx.showToast({ title: '你已经是永久VIP了', icon: 'none' });
        return;
      }
      
      const result = db.spendCoins(product.price);
      if (!result.ok) {
        wx.showModal({
          title: '购买失败',
          content: result.message,
          showCancel: false
        });
        return;
      }

      // 设置VIP（永久或30天）
      if (product.type === 'vip_permanent') {
        db.setVip(true, true); // 永久VIP
        wx.showModal({
          title: '购买成功',
          content: '恭喜成为永久VIP会员！',
          showCancel: false,
          success: () => {
            this.onShow();
          }
        });
      } else {
        db.setVip(true, false, product.days); // 30天VIP
        const expireDate = new Date(Date.now() + product.days * 24 * 60 * 60 * 1000);
        wx.showModal({
          title: '购买成功',
          content: `恭喜成为VIP会员！有效期至 ${expireDate.getMonth() + 1}月${expireDate.getDate()}日`,
          showCancel: false,
          success: () => {
            this.onShow();
          }
        });
      }
    }
  },

  // 🆕 游戏币充值
  rechargeCoins(e) {
    const option = e.currentTarget.dataset.option;
    const totalCoins = option.coins + option.bonus;
    
    wx.showModal({
      title: '确认充值',
      content: `充值 ${option.amount} 元，获得 ${totalCoins} 游戏币（含赠送 ${option.bonus} 币）`,
      confirmText: '确认支付',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.doRecharge(option);
        }
      }
    });
  },

  // 🆕 执行充值（调用支付接口）
  doRecharge(option) {
    wx.showLoading({ title: '发起支付...', mask: true });
    
    // 本地测试：直接增加游戏币（实际应该调用云函数发起微信支付）
    // TODO: 上架后替换为真实的支付流程
    const USE_REAL_PAYMENT = false; // 设置为 true 时使用真实支付
    
    if (USE_REAL_PAYMENT) {
      // 真实支付流程（需要云函数支持）
      this.rechargeWithPayment(option);
    } else {
      // 本地测试：模拟支付成功
      setTimeout(() => {
        wx.hideLoading();
        const totalCoins = option.coins + option.bonus;
        db.addCoins(totalCoins);
        wx.showModal({
          title: '充值成功',
          content: `已到账 ${totalCoins} 游戏币（含赠送 ${option.bonus} 币）`,
          showCancel: false,
          success: () => {
            this.onShow(); // 刷新页面
          }
        });
      }, 1000);
    }
  },

  // 🆕 真实支付流程（云函数版本，预留）
  async rechargeWithPayment(option) {
    try {
      // 调用云函数创建支付订单
      const res = await wx.cloud.callFunction({
        name: 'createPayment',
        data: {
          amount: option.amount, // 支付金额（分）
          coins: option.coins + option.bonus, // 获得的游戏币
          type: 'recharge'
        }
      });

      if (res.result.code === 0) {
        // 发起微信支付
        wx.requestPayment({
          timeStamp: res.result.payment.timeStamp,
          nonceStr: res.result.payment.nonceStr,
          package: res.result.payment.package,
          signType: res.result.payment.signType,
          paySign: res.result.payment.paySign,
          success: (payRes) => {
            wx.hideLoading();
            // 支付成功，增加游戏币（云函数会自动处理）
            const totalCoins = option.coins + option.bonus;
            db.addCoins(totalCoins);
            wx.showModal({
              title: '充值成功',
              content: `已到账 ${totalCoins} 游戏币（含赠送 ${option.bonus} 币）`,
              showCancel: false,
              success: () => {
                this.onShow();
              }
            });
          },
          fail: (err) => {
            wx.hideLoading();
            wx.showToast({ title: '支付取消', icon: 'none' });
            console.error('支付失败', err);
          }
        });
      } else {
        wx.hideLoading();
        wx.showToast({ title: res.result.message || '支付失败', icon: 'none' });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '支付异常，请重试', icon: 'none' });
      console.error('支付异常', err);
    }
  }
});

