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
