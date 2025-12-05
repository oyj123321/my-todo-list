Page({
  data: {
    inputValue: '',
    todoList: [] 
  },

  // 1. 页面加载：去保险箱取数据
  onLoad() {
    const list = wx.getStorageSync('myTodo') || []
    this.setData({
      todoList: list
    })
  },

  // 2. 监听输入
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    })
  },

  // 3. 添加数据（存本地）
  addTodo() {
    if (!this.data.inputValue) return
    
    const list = this.data.todoList
    
    // --- 修改开始：把 push 字符串改成 push 对象 ---
    list.push({
      name: this.data.inputValue, // 任务内容
      completed: false            // 状态：默认未完成
    })
    // --- 修改结束 ---

    this.setData({
      todoList: list,
      inputValue: ''
    })

    wx.setStorageSync('myTodo', list) 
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