interface UserAvatarProps {
  firstName?: string | null
  lastName?: string | null
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_CLASSNAME: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-2xl',
}

export function UserAvatar({ firstName, lastName, size = 'lg' }: UserAvatarProps) {
  const initials = `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase()
  return (
    <div
      className={[
        'flex items-center justify-center rounded-full border-2 border-white font-bold shadow-sm',
        // Align color with AppHeader (blue surface)
        'bg-blue-50 text-blue-600',
        SIZE_CLASSNAME[size],
      ].join(' ')}
    >
      {initials || '?'}
    </div>
  )
}
