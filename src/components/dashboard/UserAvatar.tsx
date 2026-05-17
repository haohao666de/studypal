import type { User } from '../../auth/types'

type Props = {
  user: User | null
  size?: number
  className?: string
}

function UserAvatar({ user, size = 36, className = '' }: Props) {
  const initial = user?.email?.[0]?.toUpperCase() ?? '?'
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) }

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={user.email}
        loading="lazy"
        style={style}
        className={`shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 ${className}`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 font-semibold text-white ${className}`}
    >
      {initial}
    </span>
  )
}

export default UserAvatar
