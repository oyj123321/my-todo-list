// utils/db.js

export function getTodoList() {
  return wx.getStorageSync('myTodo') || [];
}

export function saveTodoList(list) {
  wx.setStorageSync('myTodo', list);
}

export function addTodo(task) {
  const list = getTodoList();
  list.push(task);
  saveTodoList(list);
  return list;
}

export function deleteTodo(index) {
  const list = getTodoList();
  list.splice(index, 1);
  saveTodoList(list);
  return list;
}

export function getHeroStats() {
  return wx.getStorageSync('hero_stats') || { level: 1, exp: 0 };
}

export function saveHeroStats(stats) {
  wx.setStorageSync('hero_stats', stats);
}

export function addExp(isUrgent) {
  let stats = getHeroStats();
  const gain = isUrgent ? 20 : 10;
  stats.exp += gain;

  const need = stats.level * 100;
  let levelUp = false;

  if (stats.exp >= need) {
    stats.exp -= need;
    stats.level += 1;
    levelUp = true;
  }

  saveHeroStats(stats);

  return { stats, gain, levelUp };
}

// 获取排行榜数据（当前版本：本地 + 模拟数据）
export function getRankList() {
  const me = getHeroStats();
  const mock = [
    { nickname: '小红', avatar: 'https://dummyimage.com/80x80/ff9800/ffffff&text=红', level: 4, exp: 10 },
    { nickname: '小蓝', avatar: 'https://dummyimage.com/80x80/2196f3/ffffff&text=蓝', level: 3, exp: 50 }
  ];
  mock.push({ nickname: '我', avatar: 'https://dummyimage.com/80x80/4caf50/ffffff&text=我', level: me.level, exp: me.exp });
  // 排名规则：等级优先，其次经验
  mock.sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    return b.exp - a.exp;
  });
  return mock;
}