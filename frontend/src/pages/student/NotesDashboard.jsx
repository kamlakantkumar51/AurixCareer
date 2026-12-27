import { useState, useMemo } from 'react'
import {
  Search,
  BookOpen,
  FileText,
  Download,
  ExternalLink,
  Code2,
  Database,
  Globe,
  Wrench,
  Brain,
  Coffee,
  LayoutList,
  LayoutGrid,
  X
} from 'lucide-react'

// Categories and their reference PDFs (file names must match public/notes/*)
const notesData = [
  {
    id: 'cs-fundamentals',
    title: 'CS Fundamentals',
    shortLabel: 'CS',
    icon: Code2,
    accent: 'text-sky-600 dark:text-sky-400',
    files: [
      { title: 'C Programming Basic Notes for Beginners (Part 1)', file: 'C Programming Basic Notes for Beginners Part-1.pdf' },
      { title: 'OOP Concepts', file: 'Oops Concepts.pdf' }
    ]
  },
  {
    id: 'java',
    title: 'Java',
    shortLabel: 'Java',
    icon: Coffee,
    accent: 'text-amber-600 dark:text-amber-400',
    files: [
      { title: 'Star Patterns Programs in Java', file: 'Star Patterns Programs in Java.pdf' }
    ]
  },
  {
    id: 'databases',
    title: 'Databases',
    shortLabel: 'Databases',
    icon: Database,
    accent: 'text-emerald-600 dark:text-emerald-400',
    files: [
      { title: 'SQL Notes for Beginners (Part 1)', file: 'SQL Notes for Beginners Part-1.pdf' }
    ]
  },
  {
    id: 'web-dev',
    title: 'Web Development',
    shortLabel: 'Web',
    icon: Globe,
    accent: 'text-violet-600 dark:text-violet-400',
    files: [
      { title: 'Full Stack Web Development Notes', file: 'Full Stack Web Development Notes.pdf' }
    ]
  },
  {
    id: 'aptitude',
    title: 'Aptitude',
    shortLabel: 'Aptitude',
    icon: Brain,
    accent: 'text-rose-600 dark:text-rose-400',
    files: [
      { title: 'Aptitude Shortcuts', file: 'Aptitude Shortcuts.pdf' }
    ]
  },
  {
    id: 'productivity-tools',
    title: 'Productivity & Tools',
    shortLabel: 'Tools',
    icon: Wrench,
    accent: 'text-zinc-500 dark:text-[#8a8f98]',
    files: [
      { title: 'AI Productivity Tools', file: 'AI Productivity Tools.pdf' },
      { title: 'Excel Shortcut Keys', file: 'Excel Shortcut Keys.pdf' },
      { title: 'VS Code Shortcut Keys', file: 'VS Code Shortcut Keys.pdf' },
      { title: 'How to Make Symbols with Keyboard', file: 'How to Make Symbols with Keyboard.pdf' }
    ]
  }
]

export default function NotesDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [viewMode, setViewMode] = useState('list')

  const totalFiles = useMemo(
    () => notesData.reduce((sum, cat) => sum + cat.files.length, 0),
    []
  )

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return notesData
      .filter((cat) => activeCategory === 'all' || cat.id === activeCategory)
      .map((category) => {
        if (!q || category.title.toLowerCase().includes(q)) {
          return category
        }
        const matchedFiles = category.files.filter(
          (f) => f.title.toLowerCase().includes(q) || f.file.toLowerCase().includes(q)
        )
        return matchedFiles.length > 0 ? { ...category, files: matchedFiles } : null
      })
      .filter(Boolean)
  }, [searchQuery, activeCategory])

  const visibleCount = filteredData.reduce((sum, cat) => sum + cat.files.length, 0)

  return (
    <div className="max-w-[980px] mx-auto pb-16">

      {/* Top Filter Tabs & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`h-7 px-3 rounded-full text-[12px] font-medium transition-colors border ${
              activeCategory === 'all'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white/[0.11] dark:text-[#f4f4f5] dark:border-white/[0.12]'
                : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-900 hover:bg-zinc-100 dark:text-[#8a8f98] dark:hover:text-[#e4e4e7] dark:hover:bg-white/[0.04]'
            }`}
          >
            All
          </button>
          {notesData.map((cat) => {
            const active = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`h-7 px-3 rounded-full text-[12px] font-medium transition-colors border ${
                  active
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white/[0.11] dark:text-[#f4f4f5] dark:border-white/[0.12]'
                    : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-900 hover:bg-zinc-100 dark:text-[#8a8f98] dark:hover:text-[#e4e4e7] dark:hover:bg-white/[0.04]'
                }`}
              >
                {cat.shortLabel}
              </button>
            )
          })}
        </div>

        {/* View switcher */}
        <div className="inline-flex items-center p-0.5 rounded-[6px] border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03]">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            title="List view"
            aria-label="List view"
            className={`p-1 rounded-[4px] transition-colors ${
              viewMode === 'list'
                ? 'bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-[#f4f4f5] shadow-xs'
                : 'text-zinc-400 dark:text-[#6b7078] hover:text-zinc-800 dark:hover:text-[#d4d4d8]'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title="Grid view"
            aria-label="Grid view"
            className={`p-1 rounded-[4px] transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-[#f4f4f5] shadow-xs'
                : 'text-zinc-400 dark:text-[#6b7078] hover:text-zinc-800 dark:hover:text-[#d4d4d8]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="mb-8">
        <div className="w-9 h-9 rounded-[8px] bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200 dark:border-white/[0.08] flex items-center justify-center mb-4">
          <BookOpen className="w-[18px] h-[18px] text-zinc-700 dark:text-[#d4d4d8]" strokeWidth={1.75} />
        </div>

        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-zinc-950 dark:text-[#f4f4f5] leading-tight">
          Notes
        </h1>
        <p className="mt-1.5 text-[14px] text-zinc-500 dark:text-[#8a8f98] leading-relaxed">
          Reference PDFs and quick study sheets, grouped by topic.
        </p>

        {/* Metadata + Inline Search */}
        <div className="mt-5 pt-5 border-t border-zinc-200/70 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[12px] text-zinc-500 dark:text-[#8a8f98] tabular-nums">
            <span>
              <strong className="font-medium text-zinc-900 dark:text-[#f4f4f5]">{visibleCount}</strong>
              {visibleCount !== totalFiles ? ` of ${totalFiles}` : ''} PDFs
            </span>
            <span className="text-zinc-300 dark:text-white/[0.12]">·</span>
            <span>
              <strong className="font-medium text-zinc-900 dark:text-[#f4f4f5]">{filteredData.length}</strong>{' '}
              {filteredData.length === 1 ? 'topic' : 'topics'}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter notes..."
              className="w-full h-8 pl-8 pr-7 rounded-[6px] border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] focus:bg-white dark:focus:bg-[#141518] focus:border-zinc-400 dark:focus:border-white/[0.2] text-[12px] text-zinc-900 dark:text-[#f4f4f5] placeholder:text-zinc-400 dark:placeholder:text-[#6b7078] outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:text-[#6b7078] dark:hover:text-[#e4e4e7]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Notes Content */}
      {filteredData.length === 0 ? (
        <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] py-16 px-6 text-center">
          <Search className="w-5 h-5 text-zinc-400 dark:text-[#6b7078] mx-auto mb-3" />
          <p className="text-[13px] font-medium text-zinc-800 dark:text-[#e4e4e7]">
            No matching notes
          </p>
          <p className="text-[12px] text-zinc-500 dark:text-[#6b7078] mt-1">
            Nothing matched “{searchQuery}”. Try another keyword or clear the filter.
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setActiveCategory('all') }}
            className="mt-4 h-7 px-3 rounded-[6px] border border-zinc-200 dark:border-white/[0.09] text-[12px] text-zinc-700 dark:text-[#d4d4d8] hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-7">
          {filteredData.map((category) => {
            const Icon = category.icon
            return (
              <section key={category.id} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Icon className={`w-3.5 h-3.5 ${category.accent}`} strokeWidth={1.85} />
                  <h2 className="text-[13px] font-medium text-zinc-900 dark:text-[#f4f4f5]">
                    {category.title}
                  </h2>
                  <span className="text-[11px] text-zinc-400 dark:text-[#6b7078] tabular-nums">
                    {category.files.length}
                  </span>
                </div>

                <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] divide-y divide-zinc-200/70 dark:divide-white/[0.05] overflow-hidden">
                  {category.files.map((file) => (
                    <div
                      key={file.file}
                      className="group flex items-center justify-between gap-4 px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <a
                        href={`/notes/${file.file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <FileText
                          className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078] group-hover:text-zinc-700 dark:group-hover:text-[#c7cad1] shrink-0 transition-colors"
                          strokeWidth={1.75}
                        />
                        <span className="text-[13px] text-zinc-800 dark:text-[#e4e4e7] group-hover:text-zinc-950 dark:group-hover:text-white truncate">
                          {file.title}
                        </span>
                      </a>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-[#5c6169] mr-1">
                          PDF
                        </span>
                        <a
                          href={`/notes/${file.file}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-6 px-2.5 rounded-[5px] border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-[11px] font-medium text-zinc-700 dark:text-[#d4d4d8] inline-flex items-center gap-1 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                          <span>Open</span>
                        </a>
                        <a
                          href={`/notes/${file.file}`}
                          download
                          title={`Download ${file.title}`}
                          aria-label={`Download ${file.title}`}
                          className="h-6 w-6 rounded-[5px] border border-zinc-200 dark:border-white/[0.08] bg-transparent hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-zinc-500 dark:text-[#8a8f98] hover:text-zinc-900 dark:hover:text-[#f4f4f5] inline-flex items-center justify-center transition-colors"
                        >
                          <Download className="w-3 h-3" strokeWidth={1.75} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredData.map((category) => {
            const Icon = category.icon
            return (
              <div
                key={category.id}
                className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] flex flex-col overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-zinc-200/70 dark:border-white/[0.06] flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 ${category.accent} shrink-0`} strokeWidth={1.85} />
                    <h2 className="text-[13px] font-medium text-zinc-900 dark:text-[#f4f4f5] truncate">
                      {category.title}
                    </h2>
                  </div>
                  <span className="text-[11px] text-zinc-400 dark:text-[#6b7078] tabular-nums">
                    {category.files.length}
                  </span>
                </div>

                <div className="divide-y divide-zinc-200/60 dark:divide-white/[0.04] flex-1">
                  {category.files.map((file) => (
                    <div
                      key={file.file}
                      className="group flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <a
                        href={`/notes/${file.file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 min-w-0 flex-1"
                      >
                        <FileText className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078] shrink-0" strokeWidth={1.75} />
                        <span className="text-[12.5px] text-zinc-800 dark:text-[#e4e4e7] group-hover:text-zinc-950 dark:group-hover:text-white truncate">
                          {file.title}
                        </span>
                      </a>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`/notes/${file.file}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open PDF"
                          aria-label={`Open ${file.title}`}
                          className="h-6 w-6 rounded-[5px] hover:bg-zinc-200/60 dark:hover:bg-white/[0.08] text-zinc-400 dark:text-[#6b7078] hover:text-zinc-900 dark:hover:text-[#f4f4f5] inline-flex items-center justify-center transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                        </a>
                        <a
                          href={`/notes/${file.file}`}
                          download
                          title="Download PDF"
                          aria-label={`Download ${file.title}`}
                          className="h-6 w-6 rounded-[5px] hover:bg-zinc-200/60 dark:hover:bg-white/[0.08] text-zinc-400 dark:text-[#6b7078] hover:text-zinc-900 dark:hover:text-[#f4f4f5] inline-flex items-center justify-center transition-colors"
                        >
                          <Download className="w-3 h-3" strokeWidth={1.75} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
