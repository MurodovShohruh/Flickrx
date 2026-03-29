import { User } from '../../types'

interface Props {
  user: Pick<User, 'username' | 'profile_image'>
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
}

export default function Avatar({ user, size = 'md', className = '' }: Props) {
  return (
    <div
      className={`${sizes[size]} rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden ${className}`}
    >
      {user.profile_image ? (
        <img
          src={user.profile_image}
          alt={user.username}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-primary font-bold">
          {user.username[0].toUpperCase()}
        </span>
      )}
    </div>
  )
}
