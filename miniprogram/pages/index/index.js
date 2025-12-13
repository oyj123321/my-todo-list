import * as db from '../../utils/db.js';



Page({
  // --- 1. 数据中心 (Model) ---
  data: {
    inputValue: '',   // 暂存输入框里的文字
    isUrgent: false,  // 【新增】暂存开关的状态（true是开，false是关）
    todoList: [],     // 存放所有任务的“档案袋”列表
    finishedCount: 0, // 完成数量
    percent: 0,       // 完成进度百分比
    showReward: false, // 是否显示奖励提示
    rewardInfo: null   // 奖励信息
  },
// === 1. 新增：每次打开页面，去缓存读取数据 ===
onShow: function () {
  // 这里的 key 必须是你存的时候用的那个，我看你代码里用的是 'myTodo'
  const list = db.getTodoList();
 
  
  // 如果仓库里有货，就摆出来
  if (list && list.length) {
    this.setData({
      todoList: list
    });
    // ⚠️ 读出来后，立马算一下进度条，不然进度条是空的
    this.calculateProgress(); 
  }
},
  // === 1. 新增：计算进度的函数 ===
  calculateProgress() {
    const list = this.data.todoList;
    if (list.length === 0) {
      this.setData({ finishedCount: 0, percent: 0 });
      return;
    }

    // 核心逻辑：数一下 list 里有多少个 completed 为 true 的
    // 这里用了 filter 方法，就像过滤网一样，只留下做完的任务
    const doneItems = list.filter(item => item.completed);
    const count = doneItems.length;

    // 算百分比：(完成数 / 总数) * 100
    // Math.round 是四舍五入取整
    const per = Math.round((count / list.length) * 100);

    this.setData({
      finishedCount: count,
      percent: per
    });
  },
  // === 纯本地版 askAI 函数 ===
  askAI() {
    const goal = this.data.inputValue;
    if (!goal) {
      wx.showToast({ title: '先写个目标呀', icon: 'none' });
      return;
    }

    // 🆕 权限检查：每月5次免费，VIP无限，超出后10币/次
    const permission = db.checkAIPermission();
    if (!permission.ok) {
      wx.showModal({
        title: '使用受限',
        content: permission.message + '，是否前往商城？',
        confirmText: '去商城',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/shop/shop' });
          }
        }
      });
      return;
    }

    // 显示使用提示
    let usageTip = '';
    if (permission.method === 'vip') {
      usageTip = 'VIP用户免费使用';
    } else if (permission.method === 'free') {
      usageTip = `免费使用（本月剩余 ${permission.remaining} 次）`;
    } else if (permission.method === 'coins') {
      usageTip = `将扣除 ${permission.cost} 游戏币`;
    }
    
    if (usageTip) {
      wx.showToast({ title: usageTip, icon: 'none', duration: 1500 });
    }

    // 如果不是VIP且不是免费，扣除游戏币
    if (permission.method === 'coins') {
      const result = db.spendCoins(permission.cost);
      if (!result.ok) {
        wx.showToast({ title: result.message, icon: 'none' });
        return;
      }
    }

    wx.showLoading({ title: 'AI 思考中...', mask: true });

    // ⚠️⚠️⚠️ 你的 DeepSeek Key
    const MY_API_KEY = "sk-7087e0ee1cd647989442f2470f737f27"; 

    const prompt = `请把目标“${goal}”拆解成2到3个一天内具体的执行步骤并且附上每一个步骤大概花费的时间（如果一天做不完，提示明天大概的任务）。
    要求：
    1. 直接返回一个 JSON 字符串数组。
    2. 不要包含任何 markdown 标记或其他解释性文字。
    3. 格式示例：["步骤1", "步骤2", "步骤3"]`;

    wx.request({
      url: 'https://api.deepseek.com/chat/completions',
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MY_API_KEY}` 
      },
      data: {
        model: "deepseek-chat", 
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7
      },
      success: (res) => {
        if (res.statusCode !== 200) {
          wx.hideLoading();
          wx.showModal({
            title: '请求失败',
            content: `错误代码：${res.statusCode}`,
            showCancel: false
          });
          return;
        }

        try {
          const aiText = res.data.choices[0].message.content;
          const newTasksNames = JSON.parse(aiText);

          // 1. 拿到当前内存里的列表
          const list = this.data.todoList; 

          // 2. 把新任务加进去
          newTasksNames.forEach(taskName => {
            list.push({
              name: taskName,
              completed: false,
              isUrgent: false,
              createTime: new Date().getTime(),
              lastCompletedTime: 0 // 🆕 防刷：记录完成时间
            });
          });

          // 3. 更新屏幕 (View)
          this.setData({
            todoList: list,
            inputValue: ''
          });

          // 4. 【关键修改】保存到本地缓存 (Storage)
          // 这行代码的意思是：把最新的 list 列表，覆盖存入 'todo_data' 这个箱子里
          // 这样下次打开小程序，只要读取 'todo_data'，数据就在！
          db.saveTodoList(list);

          // 🆕 记录AI使用次数
          db.recordAIUsage();

          wx.showToast({ title: '拆解并存档完成！', icon: 'success' });

        } catch (error) {
          console.error("解析失败", error);
          wx.showToast({ title: 'AI 没听懂，重试一下', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error("网络错误", err);
        wx.showToast({ title: '网络开小差了', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
    this.calculateProgress();
  },
  // --- 2. 监听输入框 (View -> Logic) ---
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
    this.calculateProgress();
  },

  // --- 3. 【新增】监听紧急开关 (View -> Logic) ---
  // 当你在界面上拨动开关，这个函数就会被触发
  onSwitchChange(e) {
    // e.detail.value 会告诉你开关现在是 true 还是 false
    console.log("开关状态变了：", e.detail.value); 
    
    this.setData({
      isUrgent: e.detail.value
    });
    this.calculateProgress();
  },

  // --- 4. 添加任务核心逻辑 (Logic -> View) ---
  addTodo() {
    // A. 取值：从 data 里拿到用户刚才输入的内容和开关状态
    const content = this.data.inputValue;
    const isUrgent = this.data.isUrgent;

    // B. 校验：如果用户啥都没写，就直接结束，不往下执行
    if (!content) {
      return; 
    }

    // C. 打包：把零散的信息封装成一个“对象”(Object)
    // 这就是我们之前说的“档案袋”，以后要加“耗时”也是加在这里
    const newTask = {
      name: content,      // 任务名
      completed: false,   // 默认没做完
      isUrgent: isUrgent, // 记录是否紧急
      lastCompletedTime: 0 // 🆕 防刷：记录完成时间
    };

    // D. 排队策略：获取当前列表
    const list = this.data.todoList;

    // --- 关键逻辑教学 ---
    if (isUrgent) {
      // 如果是紧急任务，使用 unshift() 插队到数组最前面
      list.unshift(newTask); 
    } else {
      // 如果是普通任务，使用 push() 排队到数组最后面
      list.push(newTask);
    }

    // E. 渲染：通知微信更新界面，并重置输入框和开关
    this.setData({
      todoList: list,     // 更新列表
      inputValue: '',     // 清空输入框
      isUrgent: false     // 【体验优化】添加完后，自动把开关关掉
    });
    // === 【一定要补上这一句】 ===
    // 手动加完任务，也要存进保险箱！
    db.saveTodoList(list);
    // ==========================
    this.calculateProgress();
  },



  // 4. 删除数据（更新本地）
  deleteTodo(e) {
    const index = e.currentTarget.dataset.index
    
    wx.showModal({
      title: '提示',
      content: '确定要删除这条吗？',
      success: (res) => {
        if (res.confirm) {
          const list = this.data.todoList
          list.splice(index, 1) // 删掉对应的那一条

          this.setData({
            todoList: list
          })

          // 更新保险箱
          db.saveTodoList(list);
        }
      }
    })
  },



  // 点击切换“完成/未完成”状态
  toggleTodo(e) {
    const index = e.currentTarget.dataset.index
    const list = this.data.todoList
    const task = list[index]
    const wasCompleted = task.completed

    // 取反：如果是 true 变 false，是 false 变 true
    task.completed = !task.completed
    
    // === 🆕 防刷机制：只有从未完成变成完成时才给经验 ===
    // 1. 必须是状态从 false 变成 true（从未完成变成完成）
    // 2. 检查是否在短时间内重复完成（30秒内）
    // 3. 防止快速切换状态刷经验
    const now = Date.now()
    const lastCompletedTime = task.lastCompletedTime || 0
    const timeSinceLastComplete = now - lastCompletedTime
    const COOLDOWN_TIME = 30000 // 30秒冷却时间
    
    if (task.completed && !wasCompleted) {
      // 从未完成变成完成
      if (timeSinceLastComplete < COOLDOWN_TIME && lastCompletedTime > 0) {
        // 短时间内重复完成，不给经验
        wx.showToast({
          title: '操作过于频繁，请稍后再试',
          icon: 'none',
          duration: 2000
        });
        // 恢复状态
        task.completed = false
      } else {
        // 正常完成，给经验
        task.lastCompletedTime = now // 记录完成时间
        const result = db.addExp(task.isUrgent);
        
        // 如果升级了，显示升级提示
        if (result.levelUp) {
          const coinReward = (result.stats.level - 1) * 10 + 10;
          const totalCoins = result.coinGain + coinReward;
          this.showRewardToast({
            title: '🎉 升级到 Lv.' + result.stats.level + '！',
            rewards: [
              { icon: '⭐', text: `+${result.gain} 经验` },
              { icon: '💰', text: `+${totalCoins} 游戏币` },
              { icon: '🎁', text: `升级奖励 +${coinReward} 币` }
            ]
          });
        } else {
          // 没升级，显示经验增加提示
          const urgentText = task.isUrgent ? '紧急任务' : '普通任务';
          this.showRewardToast({
            title: '✅ ' + urgentText + '完成！',
            rewards: [
              { icon: '⭐', text: `+${result.gain} 经验` },
              { icon: '💰', text: `+${result.coinGain} 游戏币` }
            ]
          });
        }
      }
    } else if (!task.completed && wasCompleted) {
      // 从完成变成未完成
      // 如果是在30秒内取消完成，保留完成时间，防止快速切换刷经验
      if (timeSinceLastComplete < COOLDOWN_TIME) {
        // 短时间内取消完成，保留完成时间（防止快速切换）
        // 这样即使取消完成，也需要等待30秒后才能再次获得经验
      } else {
        // 超过30秒后取消完成，清除完成时间（允许重新完成）
        task.lastCompletedTime = 0
      }
    }
    // ======================
    this.setData({
      todoList: list
    })
    this.calculateProgress();
    db.saveTodoList(list);
  },

// ... 前面是 toggleTodo ...

  // 跳转到个人中心
  goToMine() {
    wx.navigateTo({
      url: '/pages/mine',
    })
  },

  // 跳转到排行榜
  goRank() {
    wx.navigateTo({
      url: '/pages/rank/rank',
    })
  },

  // 🆕 显示奖励提示
  showRewardToast(rewardInfo) {
    this.setData({
      rewardInfo: rewardInfo,
      showReward: true
    });
    
    // 3秒后自动隐藏
    setTimeout(() => {
      this.setData({
        showReward: false
      });
      // 延迟清除数据，等待动画完成
      setTimeout(() => {
        this.setData({
          rewardInfo: null
        });
      }, 300);
    }, 500);
  }
})