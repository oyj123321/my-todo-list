Page({
  // --- 1. 数据中心 (Model) ---
  data: {
    inputValue: '',   // 暂存输入框里的文字
    isUrgent: false,  // 【新增】暂存开关的状态（true是开，false是关）
    todoList: []      // 存放所有任务的“档案袋”列表
  },

  // --- 2. 监听输入框 (View -> Logic) ---
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
  },

  // --- 3. 【新增】监听紧急开关 (View -> Logic) ---
  // 当你在界面上拨动开关，这个函数就会被触发
  onSwitchChange(e) {
    // e.detail.value 会告诉你开关现在是 true 还是 false
    console.log("开关状态变了：", e.detail.value); 
    
    this.setData({
      isUrgent: e.detail.value
    });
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
      isUrgent: isUrgent  // 记录是否紧急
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
          wx.setStorageSync('myTodo', list) 
        }
      }
    })
  },
  // 点击切换“完成/未完成”状态
  toggleTodo(e) {
    const index = e.currentTarget.dataset.index
    const list = this.data.todoList

    // 取反：如果是 true 变 false，是 false 变 true
    list[index].completed = !list[index].completed

    this.setData({
      todoList: list
    })
    
    wx.setStorageSync('myTodo', list)
  },

// ... 前面是 toggleTodo ...

  // 跳转到个人中心
  goToMine() {
    wx.navigateTo({
      url: '/pages/mine',
    })
  }
})