export type Suggestion = {
  id: string
  title: string
  description: string
  tags: string[]
}

export const suggestions: Suggestion[] = [
  {
    id: 's1',
    title: '深入理解 React 渲染机制',
    description: '基于你最近的笔记，建议系统学习 React fiber 调度与 hooks 内部实现。',
    tags: ['React', '进阶'],
  },
  {
    id: 's2',
    title: '复习上周薄弱点：动态规划',
    description: '上周三题正确率 60%，建议重做并整理状态转移方程模板。',
    tags: ['算法', '复盘'],
  },
  {
    id: 's3',
    title: '尝试一个 Side Project',
    description: '把已学的 TypeScript + FastAPI 串起来，做一个 mini 学习日志后端。',
    tags: ['项目', '实战'],
  },
  {
    id: 's4',
    title: '休息一下',
    description: '连续学习超过 90 分钟，起来走两步、看看远处再继续。',
    tags: ['健康'],
  },
]
