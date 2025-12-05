Page({
  data: {
    inputValue: '',
    todoList: []
  },

  // --- 新增：页面加载时读取缓存 ---
  onLoad() {
    // 1. 从保险箱里取数据，钥匙叫 'myTodo'
    // 2. 如果取不到（比如第一次用），就给个空数组 []
    const list = wx.getStorageSync('myTodo') || []
    
    // 3. 放进页面显示
    this.setData({
      todoList: list
    })
  },
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    })
  },

  addTodo() {
    if (!this.data.inputValue) return
    const list = this.data.todoList
    list.push(this.data.inputValue)
    
    this.setData({
      todoList: list,
      inputValue: ''
    })

    // --- 新增：存进保险箱 ---
    wx.setStorageSync('myTodo', list) 
  },

  // --- 这里是新增的删除函数 ---
  deleteTodo(e) {
    const index = e.currentTarget.dataset.index
    wx.showModal({
      title: '提示',
      content: '确定要删除这条吗？',
      success: (res) => {
        if (res.confirm) {
          const list = this.data.todoList
          list.splice(index, 1)

          this.setData({
            todoList: list
          })

          // --- 新增：存进保险箱 ---
          wx.setStorageSync('myTodo', list) 
        }
      }
    })
  }
})