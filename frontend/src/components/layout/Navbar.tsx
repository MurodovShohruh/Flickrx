import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import {
  HiHome, HiOutlineHome,
  HiMagnifyingGlass,
  HiPlusCircle,
  HiBell, HiOutlineBell,
  HiUser, HiOutlineUser,
  HiChatBubbleLeftRight, HiOutlineChatBubbleLeftRight,
} from 'react-icons/hi2'

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/', icon: HiOutlineHome, activeIcon: HiHome, label: 'Home' },
    { to: '/explore', icon: HiMagnifyingGlass, activeIcon: HiMagnifyingGlass, label: 'Explore' },
    { to: '/upload', icon: HiPlusCircle, activeIcon: HiPlusCircle, label: 'Upload' },
    { to: '/chat', icon: HiOutlineChatBubbleLeftRight, activeIcon: HiChatBubbleLeftRight, label: 'Chat' },
    { to: '/notifications', icon: HiOutlineBell, activeIcon: HiBell, label: 'Notifications' },
    {
      to: `/profile/${user?.username}`,
      icon: HiOutlineUser,
      activeIcon: HiUser,
      label: 'Profile',
    },
  ]

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-64 flex-col border-r border-dark-border bg-dark z-40 px-4 py-8">
        <Link to="/" className="mb-10 px-3">
          <span className="text-2xl font-bold">
            Flickr<span className="text-primary">X</span>
          </span>
        </Link>

        <nav className="flex flex-col gap-1 flex-1">
          {isAuthenticated &&
            navItems.map((item) => {
              const active = pathname === item.to || pathname.startsWith(item.to + '/')
              const Icon = active ? item.activeIcon : item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all ${
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="text-2xl flex-shrink-0" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              )
            })}

          {!isAuthenticated && (
            <>
              <Link to="/login" className="btn-primary text-center mt-4">Kirish</Link>
              <Link to="/register" className="btn-ghost text-center mt-2">Ro'yxatdan o'tish</Link>
            </>
          )}
        </nav>

        {isAuthenticated && user && (
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 cursor-pointer group">
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {user.profile_image ? (
                <img src={user.profile_image} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary font-bold text-sm">{user.username[0].toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{user.username}</p>
              <p className="text-white/40 text-xs truncate">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-red-400 text-xs transition-all"
            >
              Chiq
            </button>
          </div>
        )}
      </aside>

      {/* Mobile bottom nav */}
      {isAuthenticated && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-dark border-t border-dark-border z-40 flex justify-around items-center py-2">
          {navItems.map((item) => {
            const active = pathname === item.to || pathname.startsWith(item.to + '/')
            const Icon = active ? item.activeIcon : item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 p-2 ${active ? 'text-primary' : 'text-white/50'}`}
              >
                <Icon className="text-2xl" />
                <span className="text-[10px]">{item.label}</span>
              </Link>
            )
          })}
        </nav>
      )}
    </>
  )
}
