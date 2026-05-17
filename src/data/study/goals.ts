export type Goal = {
  id: string
  title: string
  completed: boolean
}

export const goals: Goal[] = [
  { id: 'g1', title: '阅读《SICP》第 2 章 30 分钟', completed: true },
  { id: 'g2', title: 'LeetCode 每日一题', completed: true },
  { id: 'g3', title: '复盘昨日笔记 15 分钟', completed: false },
  { id: 'g4', title: '完成 TypeScript 类型体操 1 题', completed: false },
  { id: 'g5', title: '英语听力练习 20 分钟', completed: false },
  { id: 'g6', title: '记录今日学习反思', completed: false },
]
