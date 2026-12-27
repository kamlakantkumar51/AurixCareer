import { Monitor, Moon, Sun } from 'lucide-react'
import useThemeStore from '../stores/themeStore'

export default function ThemeToggle() {
  const { theme, setTheme } = useThemeStore()

  const options = [
    { key: 'light', icon: Sun, title: 'Light' },
    { key: 'system', icon: Monitor, title: 'System' },
    { key: 'dark', icon: Moon, title: 'Dark' },
  ]

  return (
    <div className="inline-flex items-center p-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06]">
      {options.map(({ key, icon: Icon, title }) => {
        const active = theme === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => setTheme(key)}
            title={`${title} mode`}
            aria-label={`${title} mode`}
            className={`p-1 rounded-[4px] transition-colors ${
              active
                ? 'bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-[#f4f4f5] shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800 dark:text-[#6b7078] dark:hover:text-[#d4d4d8]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        )
      })}
    </div>
  )
}
