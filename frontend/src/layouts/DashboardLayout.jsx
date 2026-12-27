import { useState, useEffect, useMemo } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  LayoutDashboard,
  User,
  FileText,
  Briefcase,
  Bookmark,
  Menu,
  Code,
  Target,
  BookOpen,
  Compass,
  Plus,
  Users,
  Search,
  BarChart,
  Bell,
  Building,
  CornerDownLeft,
  Send
} from 'lucide-react'
import useAuthStore from '../stores/authStore'
import Sidebar from '../components/Sidebar'

const SIDEBAR_STORAGE_KEY = 'aurix-sidebar-collapsed'

const getInitialCollapsed = () => {
  if (typeof window === 'undefined') return false
  const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY)
  if (stored !== null) return stored === 'true'
  // Tablet defaults to compact icon-only sidebar
  return window.innerWidth >= 768 && window.innerWidth < 1024
}

export default function DashboardLayout() {
  const [isCollapsed, setIsCollapsed] = useState(getInitialCollapsed)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')

  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const role = user?.role || 'STUDENT'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  // Persist desktop collapse preference
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed))
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [isCollapsed])

  // Close mobile drawer automatically when resizing up to desktop/tablet
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Unified hamburger toggle handler
  const handleToggleSidebar = () => {
    if (window.innerWidth < 768) {
      setIsMobileMenuOpen((open) => !open)
    } else {
      setIsCollapsed((collapsed) => !collapsed)
    }
  }

  // Cmd/Ctrl + K command palette + Escape handler
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsPaletteOpen((open) => !open)
        setPaletteQuery('')
      } else if (e.key === 'Escape') {
        setIsPaletteOpen(false)
        setIsMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const studentConfig = useMemo(() => ({
    workspaceName: 'Home',
    quickAction: { label: 'Browse jobs', path: '/student/jobs' },
    primary: [
      { icon: Home, label: 'Home', path: '/student/dashboard' },
      { icon: Compass, label: 'AI Navigator', path: '/student/navigator' },
      { icon: Briefcase, label: 'Jobs', path: '/student/jobs' },
    ],
    groups: [
      {
        title: 'Favorites',
        items: [
          { icon: Code, label: 'Practice', path: '/student/practice' },
          { icon: Bookmark, label: 'Saved', path: '/student/saved' },
          { icon: BookOpen, label: 'Notes', path: '/student/notes' },
        ],
      },
      {
        title: 'Workspace',
        items: [
          { icon: Send, label: 'Applications', path: '/student/applications' },
          { icon: FileText, label: 'Resumes', path: '/student/resumes' },
          { icon: User, label: 'Profile', path: '/student/profile' },
          { icon: Bell, label: 'Notifications', path: '/student/notifications' },
        ],
      },
    ],
  }), [])

  const recruiterConfig = useMemo(() => ({
    workspaceName: 'Hiring',
    quickAction: { label: 'Create job', path: '/recruiter/jobs/create' },
    primary: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/recruiter/dashboard' },
      { icon: Users, label: 'Candidates', path: '/recruiter/candidates' },
      { icon: FileText, label: 'Applications', path: '/recruiter/applications' },
      { icon: Target, label: 'Interviews', path: '/recruiter/interviews' },
    ],
    groups: [
      {
        title: 'Postings',
        items: [
          { icon: Briefcase, label: 'My Postings', path: '/recruiter/jobs' },
          { icon: Plus, label: 'Create Job', path: '/recruiter/jobs/create' },
        ],
      },
      {
        title: 'Workspace',
        items: [
          { icon: Search, label: 'Talent Search', path: '/recruiter/search' },
          { icon: BarChart, label: 'Analytics', path: '/recruiter/analytics' },
          { icon: Building, label: 'Company', path: '/recruiter/company' },
          { icon: User, label: 'Profile', path: '/recruiter/profile' },
          { icon: Bell, label: 'Notifications', path: '/recruiter/notifications' },
        ],
      },
    ],
  }), [])

  const adminConfig = useMemo(() => ({
    workspaceName: 'Admin',
    quickAction: { label: 'Dashboard', path: '/admin/dashboard' },
    primary: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
    ],
    groups: [],
  }), [])

  const navConfig = role === 'RECRUITER'
    ? recruiterConfig
    : role === 'ADMIN'
      ? adminConfig
      : studentConfig

  const allItems = useMemo(() => {
    const groupItems = navConfig.groups.flatMap((g) => g.items)
    return [...navConfig.primary, ...groupItems]
  }, [navConfig])

  const activeItem = allItems.find((item) => location.pathname === item.path)
    || allItems.find((item) => location.pathname.startsWith(`${item.path}/`))

  const filteredCommands = allItems.filter((item) =>
    item.label.toLowerCase().includes(paletteQuery.trim().toLowerCase())
  )

  const notificationPath = role === 'RECRUITER' ? '/recruiter/notifications' : '/student/notifications'
  const profilePath = role === 'RECRUITER' ? '/recruiter/profile' : '/student/profile'
  const displayHandle = (user?.email || 'user').split('@')[0]
  const initials = displayHandle.charAt(0).toUpperCase()

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#fafafa] dark:bg-[#08090a] text-zinc-900 dark:text-[#f4f4f5] font-sans">

      {/* Reusable Collapsible Sidebar */}
      <Sidebar
        navConfig={navConfig}
        user={user}
        role={role}
        isCollapsed={isCollapsed}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      {/* Main Content Area (automatically adjusts width) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white dark:bg-[#0e0f11]">
        {/* Top Navigation Header */}
        <header className="h-12 px-3 md:px-5 flex items-center justify-between border-b border-zinc-200/80 dark:border-white/[0.06] bg-white/90 dark:bg-[#0e0f11]/90 backdrop-blur-md shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            {/* Hamburger Toggle — visible on all screen sizes */}
            <button
              type="button"
              onClick={handleToggleSidebar}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isCollapsed}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-7 h-7 rounded-[6px] flex items-center justify-center text-zinc-500 dark:text-[#8a8f98] hover:text-zinc-950 dark:hover:text-[#f4f4f5] hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25"
            >
              <Menu className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <span className="h-4 w-px bg-zinc-200 dark:bg-white/[0.08] hidden sm:inline-block shrink-0" />

            <div className="flex items-center text-[13px] min-w-0">
              <span className="font-medium text-zinc-900 dark:text-[#f4f4f5] truncate">
                {activeItem ? activeItem.label : navConfig.workspaceName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => { setIsPaletteOpen(true); setPaletteQuery('') }}
              className="hidden sm:flex items-center gap-2 h-7 px-2.5 w-44 lg:w-56 rounded-[6px] border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.05] text-[12px] text-zinc-400 dark:text-[#6b7078] transition-colors"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Jump to...</span>
              <kbd className="text-[10px] font-medium px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-white/[0.06] text-zinc-500 dark:text-[#8a8f98] leading-none">
                ⌘K
              </kbd>
            </button>

            <Link
              to={notificationPath}
              title="Notifications"
              aria-label="Notifications"
              className="relative w-7 h-7 rounded-[6px] flex items-center justify-center text-zinc-500 dark:text-[#8a8f98] hover:text-zinc-900 dark:hover:text-[#f4f4f5] hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors"
            >
              <Bell className="w-[15px] h-[15px]" strokeWidth={1.75} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
            </Link>

            <Link
              to={profilePath}
              title="Profile"
              aria-label="Profile"
              className="md:hidden w-7 h-7 rounded-full bg-zinc-200 dark:bg-white/[0.1] flex items-center justify-center text-[11px] font-medium text-zinc-900 dark:text-[#f4f4f5]"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-white dark:bg-[#0e0f11]">
          <div className="p-4 md:p-6 lg:px-8 lg:py-6 page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Command Palette Modal */}
      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[16vh] px-4 bg-black/50 backdrop-blur-[2px] anim-fade-in"
          onClick={() => setIsPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[12px] border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#141518] shadow-[0_24px_80px_rgba(0,0,0,0.55)] overflow-hidden anim-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 h-12 border-b border-zinc-200 dark:border-white/[0.07]">
              <Search className="w-4 h-4 text-zinc-400 dark:text-[#6b7078] shrink-0" />
              <input
                type="text"
                autoFocus
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Type a page or action..."
                className="flex-1 bg-transparent text-[13px] text-zinc-900 dark:text-[#f4f4f5] placeholder:text-zinc-400 dark:placeholder:text-[#6b7078] focus:outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredCommands[0]) {
                    navigate(filteredCommands[0].path)
                    setIsPaletteOpen(false)
                  }
                }}
              />
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-[#8a8f98]">
                Esc
              </kbd>
            </div>

            <div className="max-h-72 overflow-y-auto p-1.5">
              {filteredCommands.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-zinc-400 dark:text-[#6b7078]">
                  No matching pages
                </p>
              ) : (
                filteredCommands.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path)
                        setIsPaletteOpen(false)
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-[7px] text-[13px] text-zinc-700 dark:text-[#d4d4d8] hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-white transition-colors text-left"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-zinc-400 dark:text-[#6b7078] shrink-0" strokeWidth={1.75} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <CornerDownLeft className="w-3.5 h-3.5 text-zinc-300 dark:text-[#4b4f56] shrink-0" />
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
