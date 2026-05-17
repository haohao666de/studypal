export type NavItem = {
  id: string
  label: string
  icon: 'home' | 'target' | 'trend' | 'settings' | 'chat'
  path: string
}

export const navigation: NavItem[] = [
  { id: 'analytics', label: '学习数据', icon: 'home', path: '/' },
  { id: 'ai-chat', label: 'AI 对话建议', icon: 'chat', path: '/chat' },
  { id: 'goals', label: '学习目标', icon: 'target', path: '/goals' },
]
