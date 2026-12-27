import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Monitor,
  Moon,
  Sun,
  User,
  X
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import useThemeStore from '../stores/themeStore'

export const BrandMark = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <mask id="aurix-arrow-cutout">
        <rect width="100" height="100" fill="white" />
        <polygon
          points="18,86 80,50 85,55 95,25 65,30 70,40 12,74"
          fill="black"
          stroke="black"
          strokeWidth="6"
          strokeLinejoin="round"
        />
      </mask>
    </defs>
    <polygon
      points="45,15 55,15 85,90 65,90 50,50 35,90 15,90"
      className="text-zinc-900 dark:text-[#f4f4f5]"
      fill="currentColor"
      mask="url(#aurix-arrow-cutout)"
    />
    <polygon points="18,86 80,50 85,55 95,25 65,30 70,40 12,74" fill="#d99a2e" />
  </svg>
)

const isPathActive = (pathname, itemPath) =>
  pathname === itemPath || pathname.startsWith(`${itemPath}/`)

export default function Sidebar({
  navConfig,
  user,
  role,
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
  onLogout
}) {
  const location = useLocation()
  const { theme, setTheme } = useThemeStore()

  // Track open/closed state of collapsible sections when expanded
  const [openGroups, setOpenGroups] = useState({})
  // Unclipped fixed-position tooltip for collapsed icon mode
  const [tooltip, setTooltip] = useState(null)
  // Popovers used in collapsed mode
  const [openPopover, setOpenPopover] = useState(null) // 'theme' | 'profile' | null

  const themeBtnRef = useRef(null)
  const profileBtnRef = useRef(null)
  const popoverRef = useRef(null)

  const profilePath = role === 'RECRUITER' ? '/recruiter/profile' : '/student/profile'
  const homePath = `/${role.toLowerCase()}/dashboard`
  const displayHandle = (user?.email || 'user').split('@')[0]
  const initials = displayHandle.charAt(0).toUpperCase()

  // Clear tooltips and popovers whenever sidebar state or route changes
  useEffect(() => {
    setTooltip(null)
    setOpenPopover(null)
  }, [isCollapsed, location.pathname, isMobileOpen])

  // Close popovers on outside click or Escape
  useEffect(() => {
    if (!openPopover) return
    const handleOutside = (e) => {
      if (
        popoverRef.current?.contains(e.target) ||
        themeBtnRef.current?.contains(e.target) ||
        profileBtnRef.current?.contains(e.target)
      ) {
        return
      }
      setOpenPopover(null)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenPopover(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [openPopover])

  const showTooltip = (e, label) => {
    if (!isCollapsed || isMobileOpen) return
    const rect = e.currentTarget.getBoundingClientRect()
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10
    })
  }

  const hideTooltip = () => setTooltip(null)

  const toggleGroup = (title) => {
    setOpenGroups((prev) => ({
      ...prev,
      [title]: prev[title] === false ? true : false
    }))
  }

  const ActiveThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor

  const themeOptions = [
    { key: 'light', label: 'Light', icon: Sun },
    { key: 'system', label: 'System', icon: Monitor },
    { key: 'dark', label: 'Dark', icon: Moon }
  ]

  // Mobile drawer is always visually expanded regardless of desktop collapsed state
  const compact = isCollapsed && !isMobileOpen

  const renderNavLink = (item) => {
    const Icon = item.icon
    const active = isPathActive(location.pathname, item.path)

    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={onCloseMobile}
        onMouseEnter={(e) => showTooltip(e, item.label)}
        onMouseLeave={hideTooltip}
        onFocus={(e) => showTooltip(e, item.label)}
        onBlur={hideTooltip}
        aria-label={compact ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`group flex items-center rounded-[7px] text-[13px] transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25 ${
          compact
            ? 'justify-center w-9 h-9 mx-auto'
            : 'gap-2.5 px-2.5 py-[7px]'
        } ${
          active
            ? 'bg-zinc-200/80 dark:bg-white/[0.09] text-zinc-950 dark:text-[#f4f4f5] font-medium'
            : 'text-zinc-600 dark:text-[#8a8f98] hover:bg-zinc-100 dark:hover:bg-white/[0.045] hover:text-zinc-950 dark:hover:text-[#e4e4e7]'
        }`}
      >
        <Icon
          className={`w-[16px] h-[16px] shrink-0 transition-colors ${
            active
              ? 'text-cyan-600 dark:text-cyan-400'
              : 'text-zinc-400 dark:text-[#6b7078] group-hover:text-zinc-700 dark:group-hover:text-[#b4b8c0]'
          }`}
          strokeWidth={1.75}
        />
        {!compact && <span className="truncate">{item.label}</span>}
      </Link>
    )
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden anim-fade-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 md:static flex flex-col shrink-0 bg-[#f8f8f9] dark:bg-[#0b0c0e] border-r border-zinc-200/80 dark:border-white/[0.06] transition-[width,transform] duration-[250ms] ease-out overflow-hidden ${
          isMobileOpen
            ? 'translate-x-0 w-[260px] shadow-2xl'
            : '-translate-x-full md:translate-x-0'
        } ${
          !isMobileOpen && (isCollapsed ? 'md:w-[68px]' : 'md:w-[244px]')
        }`}
      >
        {/* Top Branding Row */}
        <div
          className={`h-12 flex items-center border-b border-zinc-200/60 dark:border-white/[0.05] shrink-0 ${
            compact ? 'justify-center px-2' : 'justify-between px-3.5'
          }`}
        >
          <Link
            to={homePath}
            onClick={onCloseMobile}
            onMouseEnter={(e) => showTooltip(e, 'AurixCareer')}
            onMouseLeave={hideTooltip}
            className="flex items-center gap-2.5 min-w-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25 rounded-[6px]"
          >
            <span className="w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 hover:bg-zinc-200/60 dark:hover:bg-white/[0.05] transition-colors">
              <BrandMark className="w-[18px] h-[18px]" />
            </span>
            {!compact && (
              <span className="text-[14px] font-semibold tracking-[-0.015em] text-zinc-900 dark:text-[#f4f4f5] truncate">
                Aurix<span className="text-[#d99a2e]">Career</span>
              </span>
            )}
          </Link>

          {!compact && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="md:hidden p-1 rounded-[5px] text-zinc-500 hover:text-zinc-900 dark:text-[#8a8f98] dark:hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav className={`flex-1 overflow-y-auto overflow-x-hidden hide-scrollbar py-3 ${compact ? 'px-2' : 'px-2.5'}`}>
          {/* Primary items */}
          <div className="space-y-0.5">
            {navConfig.primary.map(renderNavLink)}
          </div>

          {/* Grouped sections */}
          {navConfig.groups.map((group) => {
            const groupOpen = openGroups[group.title] !== false

            return (
              <div key={group.title} className={compact ? 'mt-3 pt-3 border-t border-zinc-200/70 dark:border-white/[0.06]' : 'pt-4'}>
                {!compact && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    className="w-full flex items-center gap-1 px-2.5 pb-1.5 text-[11px] font-medium text-zinc-500 dark:text-[#6b7078] hover:text-zinc-800 dark:hover:text-[#a1a6ae] transition-colors focus:outline-none"
                  >
                    <span>{group.title}</span>
                    {groupOpen ? (
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    ) : (
                      <ChevronRight className="w-3 h-3 opacity-70" />
                    )}
                  </button>
                )}

                {(compact || groupOpen) && (
                  <div className="space-y-0.5">
                    {group.items.map(renderNavLink)}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Footer */}
        <div className={`border-t border-zinc-200/70 dark:border-white/[0.06] shrink-0 ${compact ? 'py-2.5 px-2 space-y-1.5' : 'px-3 py-2.5 space-y-2'}`}>
          {compact ? (
            <>
              {/* Compact Theme Button */}
              <button
                ref={themeBtnRef}
                type="button"
                onClick={() => setOpenPopover((p) => (p === 'theme' ? null : 'theme'))}
                onMouseEnter={(e) => { if (!openPopover) showTooltip(e, 'Appearance') }}
                onMouseLeave={hideTooltip}
                aria-label="Appearance settings"
                className={`w-9 h-9 mx-auto rounded-[7px] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25 ${
                  openPopover === 'theme'
                    ? 'bg-zinc-200/80 dark:bg-white/[0.1] text-zinc-900 dark:text-[#f4f4f5]'
                    : 'text-zinc-500 dark:text-[#8a8f98] hover:bg-zinc-100 dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-[#f4f4f5]'
                }`}
              >
                <ActiveThemeIcon className="w-[15px] h-[15px]" strokeWidth={1.75} />
              </button>

              {/* Compact Profile Avatar Menu Button */}
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => setOpenPopover((p) => (p === 'profile' ? null : 'profile'))}
                onMouseEnter={(e) => { if (!openPopover) showTooltip(e, displayHandle) }}
                onMouseLeave={hideTooltip}
                aria-label="Account menu"
                className="w-8 h-8 mx-auto rounded-full bg-zinc-200 dark:bg-white/[0.1] border border-zinc-300/70 dark:border-white/[0.1] flex items-center justify-center text-[11px] font-medium text-zinc-800 dark:text-[#f4f4f5] hover:border-zinc-400 dark:hover:border-white/[0.22] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25"
              >
                {initials}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] text-zinc-500 dark:text-[#6b7078]">Appearance</span>
                <ThemeToggle />
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <Link
                  to={profilePath}
                  onClick={onCloseMobile}
                  className="flex items-center gap-2 min-w-0 flex-1 px-1.5 py-1 -mx-1.5 rounded-[6px] hover:bg-zinc-200/60 dark:hover:bg-white/[0.04] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400/50 dark:focus-visible:ring-white/25"
                >
                  <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-white/[0.1] flex items-center justify-center text-[11px] font-medium text-zinc-800 dark:text-[#f4f4f5] shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium text-zinc-800 dark:text-[#e4e4e7] truncate leading-tight">
                      {displayHandle}
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-[#6b7078] capitalize leading-tight">
                      {role.toLowerCase()}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-1.5 rounded-[6px] text-zinc-400 dark:text-[#6b7078] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-rose-500/40"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Hover Tooltip (fixed so it never clips inside scroll container) */}
      {compact && tooltip && !openPopover && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="fixed -translate-y-1/2 z-[110] pointer-events-none px-2.5 py-1 rounded-[6px] border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#18191d] text-zinc-900 dark:text-[#f4f4f5] text-[12px] font-medium shadow-lg whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}

      {/* Collapsed Appearance Popover */}
      {compact && openPopover === 'theme' && (
        <div
          ref={popoverRef}
          style={{ left: '76px', bottom: '56px' }}
          className="fixed z-[110] w-36 p-1 rounded-[8px] border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#141518] shadow-[0_12px_40px_rgba(0,0,0,0.45)] anim-scale-in"
        >
          <p className="px-2 py-1 text-[10px] font-medium text-zinc-400 dark:text-[#6b7078] uppercase tracking-wider">
            Appearance
          </p>
          {themeOptions.map(({ key, label, icon: Icon }) => {
            const active = theme === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTheme(key)
                  setOpenPopover(null)
                }}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-[5px] text-[12px] transition-colors ${
                  active
                    ? 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-medium'
                    : 'text-zinc-600 dark:text-[#9ea3ac] hover:bg-zinc-100 dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-[#f4f4f5]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Collapsed Profile Popover */}
      {compact && openPopover === 'profile' && (
        <div
          ref={popoverRef}
          style={{ left: '76px', bottom: '12px' }}
          className="fixed z-[110] w-52 p-1.5 rounded-[8px] border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#141518] shadow-[0_12px_40px_rgba(0,0,0,0.45)] anim-scale-in"
        >
          <div className="px-2.5 py-2 border-b border-zinc-200/70 dark:border-white/[0.06] mb-1">
            <p className="text-[12px] font-medium text-zinc-900 dark:text-[#f4f4f5] truncate">
              {user?.email || displayHandle}
            </p>
            <p className="text-[10px] text-zinc-500 dark:text-[#6b7078] capitalize">
              {role.toLowerCase()}
            </p>
          </div>
          <Link
            to={profilePath}
            onClick={() => setOpenPopover(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12px] text-zinc-700 dark:text-[#d4d4d8] hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <User className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078]" strokeWidth={1.75} />
            <span>View profile</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpenPopover(null)
              onLogout()
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </>
  )
}
