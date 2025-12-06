Page({
  data: {
    pendingCount: 0 // 用来存“未完成”的数量
  },

  // ★ 关键点：使用 onShow 而不是 onLoad
  // onShow 的意思是：只要这个页面“显示”出来了（不管是第一次进，还是从别的页面返回），我就执行。
  onShow() {
    // 1. 从保险箱里取出所有的任务
    const todos = wx.getStorageSync('myTodo') || []
    
    // 2. 筛选出没做完的 (completed 是 false 的)
    // .filter 是数组过滤方法，.length 是获取数量
    const unfinished = todos.filter(item => item.completed === false).length

    // 3. 更新到页面上
    this.setData({
      pendingCount: unfinished
    })
  }
})