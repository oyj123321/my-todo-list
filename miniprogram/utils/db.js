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

// ---- 排行榜 & 好友（本地版 + 云预留） ----
const mockUsers = [
  { uid: '1001', nickname: '小红', avatar: 'https://dummyimage.com/80x80/ff9800/ffffff&text=红', level: 4, exp: 10 },
  { uid: '1002', nickname: '小蓝', avatar: 'https://dummyimage.com/80x80/2196f3/ffffff&text=蓝', level: 3, exp: 50 },
  { uid: '1003', nickname: '小绿', avatar: 'https://dummyimage.com/80x80/4caf50/ffffff&text=绿', level: 5, exp: 20 }
];

function sortRank(list) {
  return list.sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    return b.exp - a.exp;
  });
}

function getMeWithUid() {
  const me = getHeroStats();
  return {
    uid: 'me',
    nickname: '我',
    avatar: 'https://dummyimage.com/80x80/4caf50/ffffff&text=我',
    level: me.level,
    exp: me.exp
  };
}

// 全局榜（本地模拟），未来可改为云端 orderBy 查询
export function getRankList() {
  const list = [...mockUsers.map(u => ({ ...u })), getMeWithUid()];
  return sortRank(list);
}

// 好友存储（本地），云端可替换为数据库
export function getFriends() {
  return wx.getStorageSync('friends_list') || [];
}

export function saveFriends(list) {
  wx.setStorageSync('friends_list', list);
}

export function addFriendByUid(uid) {
  const trimmed = (uid || '').trim();
  if (!trimmed) return { ok: false, message: '请输入好友 UID' };
  const friends = getFriends();
  if (friends.find(f => f.uid === trimmed)) {
    return { ok: false, message: '已在好友列表中' };
  }
  if (trimmed === 'me') {
    return { ok: false, message: '不能添加自己为好友' };
  }
  const user = mockUsers.find(u => u.uid === trimmed);
  if (!user) {
    return { ok: false, message: '未找到该 UID（本地模拟）' };
  }
  friends.push(user);
  saveFriends(friends);
  return { ok: true, list: friends };
}

export function removeFriend(uid) {
  const friends = getFriends().filter(f => f.uid !== uid);
  saveFriends(friends);
  return friends;
}

// 好友榜：好友 + 自己
export function getFriendRankList() {
  const friends = getFriends();
  const list = [...friends.map(f => ({ ...f })), getMeWithUid()];
  return sortRank(list);
}

// ---- 云端预留示例 ----
// export async function getRankListCloud() {
//   const db = wx.cloud.database();
//   const res = await db.collection('users')
//     .orderBy('level', 'desc')
//     .orderBy('exp', 'desc')
//     .get();
//   return res.data;
// }
//
// export async function addFriendCloud(uid) {
//   // 根据业务自行实现写入好友关系
// }