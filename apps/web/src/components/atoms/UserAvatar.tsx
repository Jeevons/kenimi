interface UserAvatarProps {
  firstName?: string | null
  lastName?: string | null
}

export function UserAvatar({ firstName, lastName }: UserAvatarProps) {
  const initials = `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase()
  return (
    <div className="w-20 h-20 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 text-2xl font-bold border-2 border-white shadow-sm">
      {initials || '?'}
    </div>
  )
}
