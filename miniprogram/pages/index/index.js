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
  onLoad: function() {
    console.log('Page onLoad');
  },
  
  onShow: function () {
    console.log('Page onShow');
    try {
      // 这里的 key 必须是你存的时候用的那个，我看你代码里用的是 'myTodo'
      const list = db.getTodoList(); // 确保是数组，避免undefined
      
      // 无论是否有数据，都要更新页面状态（确保todoList始终是数组）
      this.setData({
        todoList: list
      });
      
      // 计算进度（空数组也会正确处理）
      this.calculateProgress(); 
    } catch (e) {
      console.error('onShow error', e);
      // 出错时至少保证列表为空，不影响页面显示
      this.setData({ todoList: [] });
    }
  },
  // === 1. 新增：计算进度的函数 ===
  calculateProgress() {
    const list = this.data.todoList || []; // 确保是数组，避免undefined
    if (!list || list.length === 0) {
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

          // 🆕 防刷：检查每日任务数量限制
          const today = new Date();
          const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
          const todayEnd = todayStart + 24 * 60 * 60 * 1000;
          
          const list = this.data.todoList;
          const todayTasks = list.filter(task => {
            const createTime = task.createTime || 0;
            return createTime >= todayStart && createTime < todayEnd;
          }).length;
          
          const MAX_TASKS_PER_DAY = 20; // 每天最多20个任务
          const remainingSlots = MAX_TASKS_PER_DAY - todayTasks;
          
          if (remainingSlots <= 0) {
            wx.hideLoading();
            wx.showModal({
              title: '任务数量已达上限',
              content: `每天最多只能添加 ${MAX_TASKS_PER_DAY} 个任务\n今天已添加 ${todayTasks} 个任务\n明天再来吧！`,
              showCancel: false,
              confirmText: '知道了'
            });
            return;
          }
          
          // 如果AI拆解的任务数量超过剩余额度，只添加能添加的部分
          const tasksToAdd = newTasksNames.slice(0, remainingSlots);
          if (tasksToAdd.length < newTasksNames.length) {
            wx.showToast({
              title: `今日剩余额度${remainingSlots}个，已添加${tasksToAdd.length}个`,
              icon: 'none',
              duration: 2000
            });
          }

          // 1. 拿到当前内存里的列表
          // 2. 把新任务加进去
          tasksToAdd.forEach(taskName => {
            list.push({
              name: taskName,
              completed: false,
              isUrgent: false,
              createTime: Date.now(),
              hasRewarded: false, // 🆕 防刷：是否已获得经验奖励
              rewardedTime: 0     // 🆕 防刷：获得奖励的时间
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

    // 🆕 防刷：检查每日任务数量限制
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const todayEnd = todayStart + 24 * 60 * 60 * 1000;
    
    const list = this.data.todoList;
    const todayTasks = list.filter(task => {
      const createTime = task.createTime || 0;
      return createTime >= todayStart && createTime < todayEnd;
    }).length;
    
    const MAX_TASKS_PER_DAY = 20; // 每天最多20个任务
    
    if (todayTasks >= MAX_TASKS_PER_DAY) {
      wx.showModal({
        title: '任务数量已达上限',
        content: `每天最多只能添加 ${MAX_TASKS_PER_DAY} 个任务\n今天已添加 ${todayTasks} 个任务\n明天再来吧！`,
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }

    // C. 打包：把零散的信息封装成一个“对象”(Object)
    // 这就是我们之前说的“档案袋”，以后要加“耗时”也是加在这里
    const newTask = {
      name: content,      // 任务名
      completed: false,   // 默认没做完
      isUrgent: isUrgent, // 记录是否紧急
      createTime: Date.now(), // 🆕 创建时间（用于统计每日任务数量）
      hasRewarded: false, // 🆕 防刷：是否已获得经验奖励
      rewardedTime: 0     // 🆕 防刷：获得奖励的时间
    };

    // D. 排队策略：获取当前列表的副本，避免直接修改 data
    const newList = [...this.data.todoList];

    // --- 关键逻辑教学 ---
    if (isUrgent) {
      // 如果是紧急任务，使用 unshift() 插队到数组最前面
      newList.unshift(newTask); 
    } else {
      // 如果是普通任务，使用 push() 排队到数组最后面
      newList.push(newTask);
    }

    // E. 渲染：通知微信更新界面，并重置输入框和开关
    this.setData({
      todoList: newList,     // 更新列表
      inputValue: '',     // 清空输入框
      isUrgent: false     // 【体验优化】添加完后，自动把开关关掉
    });
    // === 【一定要补上这一句】 ===
    // 手动加完任务，也要存进保险箱！
    db.saveTodoList(newList);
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
    
    // === 🆕 防刷机制：每个任务只能获得一次经验 ===
    // 核心逻辑：一旦任务完成并获得经验，标记为已奖励
    // 即使取消完成再完成，也不会再给经验
    
    if (task.completed && !wasCompleted) {
      // 从未完成变成完成
      // 检查是否已经获得过经验
      if (task.hasRewarded) {
        // 已经获得过经验，不再给经验（允许切换状态，但不给奖励）
        // 不显示提示，静默处理
      } else {
        // 第一次完成，给经验并标记
        task.hasRewarded = true // 标记为已奖励
        task.rewardedTime = Date.now() // 记录奖励时间
        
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
    }
    // 注意：取消完成（从完成变成未完成）不需要特殊处理
    // 因为 hasRewarded 标记会保留，即使取消完成再完成也不会再给经验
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