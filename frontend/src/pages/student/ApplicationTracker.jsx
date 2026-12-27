import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Briefcase,
  MapPin,
  Calendar,
  Clock,
  MoreHorizontal,
  ArrowRight,
  Pencil,
  Trash2,
  X,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Award,
  Inbox,
  AlertCircle,
  Loader2,
  ArrowUpDown,
  Filter,
  ChevronRight
} from 'lucide-react'
import api from '../../services/api'

const COLUMNS = [
  {
    id: 'SAVED',
    title: 'Saved',
    accentLine: 'from-slate-400/70 via-slate-500/40 to-transparent',
    dot: 'bg-slate-400',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
    dropGlow: 'border-slate-400/50 bg-slate-500/[0.06] shadow-[0_0_24px_-6px_rgba(148,163,184,0.3)]',
  },
  {
    id: 'APPLIED',
    title: 'Applied',
    accentLine: 'from-teal-400/80 via-teal-500/35 to-transparent',
    dot: 'bg-teal-400',
    badge: 'bg-teal-500/15 text-teal-300 border-teal-400/25',
    dropGlow: 'border-teal-400/55 bg-teal-500/[0.06] shadow-[0_0_28px_-6px_rgba(20,184,166,0.35)]',
  },
  {
    id: 'SCREENING',
    title: 'Screening',
    accentLine: 'from-cyan-400/80 via-cyan-500/35 to-transparent',
    dot: 'bg-cyan-400',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25',
    dropGlow: 'border-cyan-400/55 bg-cyan-500/[0.06] shadow-[0_0_28px_-6px_rgba(6,182,212,0.35)]',
  },
  {
    id: 'ASSESSMENT',
    title: 'Assessment',
    accentLine: 'from-teal-300/85 via-emerald-500/35 to-transparent',
    dot: 'bg-teal-300',
    badge: 'bg-teal-400/15 text-teal-200 border-teal-300/25',
    dropGlow: 'border-teal-300/55 bg-teal-400/[0.06] shadow-[0_0_28px_-6px_rgba(45,212,191,0.35)]',
  },
  {
    id: 'INTERVIEW',
    title: 'Interview',
    accentLine: 'from-emerald-400/90 via-emerald-500/40 to-transparent',
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    dropGlow: 'border-emerald-400/60 bg-emerald-500/[0.07] shadow-[0_0_30px_-6px_rgba(16,185,129,0.4)]',
  },
  {
    id: 'OFFER',
    title: 'Offer',
    accentLine: 'from-[#34D399] via-emerald-400/50 to-transparent',
    dot: 'bg-[#34D399]',
    badge: 'bg-emerald-400/20 text-[#6EE7B7] border-[#34D399]/35',
    dropGlow: 'border-[#34D399]/65 bg-emerald-400/[0.08] shadow-[0_0_32px_-6px_rgba(52,211,153,0.45)]',
  },
  {
    id: 'REJECTED',
    title: 'Rejected',
    accentLine: 'from-rose-400/70 via-rose-500/30 to-transparent',
    dot: 'bg-rose-400',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
    dropGlow: 'border-rose-400/50 bg-rose-500/[0.06] shadow-[0_0_26px_-6px_rgba(244,63,94,0.3)]',
  },
]

const EMPLOYMENT_TYPES = [
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'CONTRACT', label: 'Contract' },
]

const WORK_MODES = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
]

const TYPE_LABEL = Object.fromEntries(EMPLOYMENT_TYPES.map((t) => [t.value, t.label]))
const COLUMN_MAP = Object.fromEntries(COLUMNS.map((c) => [c.id, c]))

const formatShortDate = (iso) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const getInitials = (company = '') => {
  const parts = company.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'CO'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export default function ApplicationTracker() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  // Controls
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('updated')
  const [viewMode, setViewMode] = useState('kanban')
  const [mobileColumn, setMobileColumn] = useState('SAVED')

  // Drag & Drop state
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverCol, setDragOverCol] = useState(null)

  // Menus & Modal
  const [openMenuId, setOpenMenuId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    location: '',
    type: 'FULL_TIME',
    mode: 'REMOTE',
    status: 'APPLIED',
    notes: '',
  })

  const menuContainerRef = useRef(null)

  const showToast = (message, variant = 'success') => {
    setToast({ message, variant })
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 3200)
  }

  const fetchTracker = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/jobs/tracker')
      setApplications(res.data?.data || [])
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to load your applications right now.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTracker()
  }, [])

  // Close action menu on outside click / Escape
  useEffect(() => {
    if (!openMenuId) return
    const onOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenuId(null)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenuId])

  // Filtered & sorted applications
  const visibleApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = applications.filter((app) => {
      const matchesType = typeFilter === 'ALL' || app.type === typeFilter
      const matchesQuery =
        !q ||
        app.title?.toLowerCase().includes(q) ||
        app.company?.toLowerCase().includes(q) ||
        app.location?.toLowerCase().includes(q)
      return matchesType && matchesQuery
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'company') return (a.company || '').localeCompare(b.company || '')
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'applied') return new Date(b.appliedAt) - new Date(a.appliedAt)
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    })
  }, [applications, searchQuery, typeFilter, sortBy])

  // Real analytics derived strictly from persisted applications
  const stats = useMemo(() => {
    const total = applications.length
    const active = applications.filter((a) =>
      ['APPLIED', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].includes(a.status)
    ).length
    const interviews = applications.filter((a) => a.status === 'INTERVIEW').length
    const offers = applications.filter((a) => a.status === 'OFFER').length
    return { total, active, interviews, offers }
  }, [applications])

  const openAddModal = (defaultStatus = 'APPLIED') => {
    setEditingItem(null)
    setFormData({
      title: '',
      company: '',
      location: 'Remote',
      type: 'FULL_TIME',
      mode: 'REMOTE',
      status: defaultStatus,
      notes: '',
    })
    setModalOpen(true)
  }

  const openEditModal = (app) => {
    setOpenMenuId(null)
    setEditingItem(app)
    setFormData({
      title: app.title || '',
      company: app.company || '',
      location: app.location || '',
      type: app.type || 'FULL_TIME',
      mode: app.mode || 'REMOTE',
      status: app.status || 'APPLIED',
      notes: app.notes || '',
    })
    setModalOpen(true)
  }

  const handleSaveModal = async (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.company.trim()) return

    setSaving(true)
    try {
      if (editingItem) {
        const res = await api.patch(`/jobs/tracker/${editingItem.jobId}/status`, formData)
        const updated = res.data.data
        setApplications((prev) =>
          prev.map((a) => (a.jobId === editingItem.jobId ? updated : a))
        )
        showToast('Application updated')
      } else {
        const res = await api.post('/jobs/tracker', formData)
        const created = res.data.data
        setApplications((prev) => [created, ...prev])
        setMobileColumn(created.status)
        showToast('Application added')
      }
      setModalOpen(false)
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save application', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleMoveStatus = async (jobId, newStatus) => {
    setOpenMenuId(null)
    const target = applications.find((a) => a.jobId === jobId)
    if (!target || target.status === newStatus) return

    const snapshot = applications
    const nowIso = new Date().toISOString()

    // Optimistic update
    setApplications((prev) =>
      prev.map((a) => (a.jobId === jobId ? { ...a, status: newStatus, updatedAt: nowIso } : a))
    )

    try {
      const res = await api.patch(`/jobs/tracker/${jobId}/status`, { status: newStatus })
      const updated = res.data.data
      setApplications((prev) => prev.map((a) => (a.jobId === jobId ? updated : a)))
      showToast(`Moved to ${COLUMN_MAP[newStatus]?.title || newStatus}`)
    } catch (err) {
      setApplications(snapshot)
      showToast(err.response?.data?.message || 'Could not update status', 'error')
    }
  }

  const handleDelete = async (jobId) => {
    setOpenMenuId(null)
    const snapshot = applications
    setApplications((prev) => prev.filter((a) => a.jobId !== jobId))

    try {
      await api.delete(`/jobs/tracker/${jobId}`)
      showToast('Application removed')
    } catch (err) {
      setApplications(snapshot)
      showToast(err.response?.data?.message || 'Could not remove application', 'error')
    }
  }

  // Drag & Drop handlers
  const onDragStart = (e, jobId) => {
    setDraggedId(jobId)
    setOpenMenuId(null)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', jobId)
  }

  const onDragEnd = () => {
    setDraggedId(null)
    setDragOverCol(null)
  }

  const onDragOverColumn = (e, colId) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverCol !== colId) setDragOverCol(colId)
  }

  const onDropOnColumn = (e, colId) => {
    e.preventDefault()
    const jobId = e.dataTransfer.getData('text/plain') || draggedId
    setDragOverCol(null)
    setDraggedId(null)
    if (jobId) handleMoveStatus(jobId, colId)
  }

  const statCards = [
    {
      label: 'Total Applications',
      value: stats.total,
      sub: stats.total > 0 ? 'Tracked across all stages' : 'Start adding roles',
      icon: Briefcase,
      iconClass: 'text-teal-300 bg-teal-500/15 border-teal-400/25 shadow-[0_0_20px_-6px_rgba(20,184,166,0.5)]',
    },
    {
      label: 'Active Applications',
      value: stats.active,
      sub:
        stats.total > 0
          ? `${Math.round((stats.active / stats.total) * 100)}% in progress`
          : 'Applied through interview',
      icon: TrendingUp,
      iconClass: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/25 shadow-[0_0_20px_-6px_rgba(6,182,212,0.5)]',
    },
    {
      label: 'Interviews Scheduled',
      value: stats.interviews,
      sub:
        stats.total > 0
          ? `${Math.round((stats.interviews / stats.total) * 100)}% interview rate`
          : 'No interviews yet',
      icon: Sparkles,
      iconClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30 shadow-[0_0_20px_-6px_rgba(16,185,129,0.55)]',
    },
    {
      label: 'Offers Received',
      value: stats.offers,
      sub: stats.offers > 0 ? 'Congratulations!' : 'Keep pushing forward',
      icon: Award,
      iconClass: 'text-[#6EE7B7] bg-emerald-400/15 border-[#34D399]/35 shadow-[0_0_22px_-6px_rgba(52,211,153,0.6)]',
    },
  ]

  const renderCard = (app) => {
    const col = COLUMN_MAP[app.status] || COLUMNS[0]
    const isDragging = draggedId === app.jobId
    const isMenuOpen = openMenuId === app.jobId

    return (
      <article
        key={app.jobId}
        draggable
        onDragStart={(e) => onDragStart(e, app.jobId)}
        onDragEnd={onDragEnd}
        className={`group relative rounded-xl p-3.5 cursor-grab active:cursor-grabbing bg-[rgba(20,30,43,0.65)] backdrop-blur-xl border transition-all duration-200 ${
          isDragging
            ? 'opacity-70 scale-[1.02] border-emerald-400/60 shadow-[0_0_28px_-4px_rgba(16,185,129,0.45)] ring-1 ring-emerald-400/40'
            : 'border-white/[0.08] hover:border-emerald-400/35 hover:-translate-y-0.5 hover:bg-[rgba(22,34,48,0.78)] hover:shadow-[0_14px_30px_-14px_rgba(16,185,129,0.32),0_0_0_1px_rgba(20,184,166,0.1)]'
        }`}
      >
        {/* Subtle top glass reflection */}
        <div className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        {/* Card header */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-[11px] font-semibold tracking-wide text-emerald-200 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/20 overflow-hidden">
              {app.companyLogo ? (
                <img src={app.companyLogo} alt={app.company} className="w-full h-full object-cover" />
              ) : (
                getInitials(app.company)
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-[13.5px] font-semibold text-[#F8FAFC] leading-snug truncate">
                {app.title}
              </h4>
              <p className="text-[12px] text-[#94A3B8] truncate">{app.company}</p>
            </div>
          </div>

          {/* Three-dot action menu */}
          <div className="relative shrink-0" ref={isMenuOpen ? menuContainerRef : null}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setOpenMenuId((prev) => (prev === app.jobId ? null : app.jobId))
              }}
              aria-label="Application actions"
              className="w-6 h-6 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.08] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-7 z-40 w-48 rounded-xl border border-white/[0.12] bg-[#0D1420]/95 backdrop-blur-2xl p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.65)] anim-scale-in"
              >
                <button
                  type="button"
                  onClick={() => openEditModal(app)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#F8FAFC] hover:bg-white/[0.07] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Edit details</span>
                </button>

                <div className="my-1 border-t border-white/[0.07]" />
                <p className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                  Move to
                </p>
                <div className="max-h-40 overflow-y-auto hide-scrollbar space-y-0.5">
                  {COLUMNS.filter((c) => c.id !== app.status).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleMoveStatus(app.jobId, c.id)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] text-slate-300 hover:text-white hover:bg-emerald-500/10 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                        {c.title}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                    </button>
                  ))}
                </div>

                <div className="my-1 border-t border-white/[0.07]" />
                <button
                  type="button"
                  onClick={() => handleDelete(app.jobId)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Meta chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06] max-w-[140px]">
            <MapPin className="w-3 h-3 text-teal-400/80 shrink-0" />
            <span className="truncate">{app.location || 'Remote'}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
            <Briefcase className="w-3 h-3 text-emerald-400/80 shrink-0" />
            <span>{TYPE_LABEL[app.type] || app.type}</span>
          </span>
        </div>

        {/* Footer: status + dates */}
        <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border ${col.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${col.dot}`} />
            {col.title}
          </span>

          <div className="flex items-center gap-2.5 text-[10.5px] text-[#64748B] tabular-nums">
            <span className="inline-flex items-center gap-1" title={`Applied ${formatShortDate(app.appliedAt)}`}>
              <Calendar className="w-3 h-3" />
              {formatShortDate(app.appliedAt)}
            </span>
            <span className="inline-flex items-center gap-1" title={`Updated ${formatShortDate(app.updatedAt)}`}>
              <Clock className="w-3 h-3" />
              {formatShortDate(app.updatedAt)}
            </span>
          </div>
        </div>
      </article>
    )
  }

  const renderColumn = (col, isMobileSingle = false) => {
    const colApps = visibleApps.filter((a) => a.status === col.id)
    const isOver = dragOverCol === col.id

    return (
      <section
        key={col.id}
        onDragOver={(e) => onDragOverColumn(e, col.id)}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setDragOverCol((curr) => (curr === col.id ? null : curr))
          }
        }}
        onDrop={(e) => onDropOnColumn(e, col.id)}
        className={`relative flex flex-col rounded-2xl border backdrop-blur-md transition-all duration-200 overflow-hidden ${
          isMobileSingle ? 'w-full' : 'w-[292px] shrink-0 snap-start'
        } ${
          isOver
            ? col.dropGlow
            : 'border-white/[0.07] bg-[#0D1420]/70'
        }`}
      >
        {/* Subtle top gradient accent */}
        <div className={`h-[2px] w-full bg-gradient-to-r ${col.accentLine}`} />

        {/* Column Header */}
        <div className="px-3.5 py-3 flex items-center justify-between border-b border-white/[0.05]">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2 h-2 rounded-full ${col.dot} shadow-[0_0_8px_currentColor]`} />
            <h3 className="text-[13px] font-semibold text-[#F8FAFC] tracking-[-0.01em] truncate">
              {col.title}
            </h3>
            <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.07] text-[10.5px] font-medium text-[#94A3B8] tabular-nums">
              {colApps.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openAddModal(col.id)}
            title={`Add to ${col.title}`}
            aria-label={`Add application to ${col.title}`}
            className="w-6 h-6 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Column Body */}
        <div className="p-3 space-y-2.5 flex-1 min-h-[260px]">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[136px] rounded-xl bg-white/[0.03] border border-white/[0.05] animate-pulse"
                />
              ))}
            </div>
          ) : colApps.length === 0 ? (
            <div className="h-full min-h-[200px] rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] flex flex-col items-center justify-center text-center px-4 py-8">
              <div className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/[0.07] flex items-center justify-center mb-3">
                <Inbox className="w-4 h-4 text-[#64748B]" />
              </div>
              <p className="text-[12.5px] font-medium text-[#94A3B8]">No applications yet</p>
              <button
                type="button"
                onClick={() => openAddModal(col.id)}
                className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium text-emerald-300 hover:text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/20 transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add application
              </button>
            </div>
          ) : (
            colApps.map(renderCard)
          )}
        </div>
      </section>
    )
  }

  return (
    <div className="relative -m-4 md:-m-6 lg:-mx-8 lg:-my-6 min-h-[calc(100vh-3rem)] bg-[#080B12] text-[#F8FAFC] overflow-x-hidden">
      {/* Subtle Ambient Emerald / Teal Radial Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 left-[15%] w-[520px] h-[380px] rounded-full bg-emerald-500/[0.09] blur-[120px]" />
        <div className="absolute top-[22%] right-[8%] w-[460px] h-[360px] rounded-full bg-teal-500/[0.08] blur-[130px]" />
        <div className="absolute bottom-[-120px] left-[40%] w-[540px] h-[340px] rounded-full bg-[#34D399]/[0.05] blur-[140px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Main Content Wrapper */}
      <div className="relative z-10 max-w-[1600px] mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">

        {/* Header */}
        <header className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mb-2.5 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-[11px] font-medium text-[#34D399]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                Pipeline Workspace
              </div>
              <h1 className="text-2xl md:text-[28px] font-bold tracking-[-0.025em] text-[#F8FAFC] leading-tight">
                Application Tracker
              </h1>
              <p className="mt-1 text-[13.5px] text-[#94A3B8]">
                Take control of your job search journey.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openAddModal('APPLIED')}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-gradient-to-r from-[#10B981] to-[#14B8A6] hover:from-[#34D399] hover:to-[#14B8A6] text-[#04120E] text-[13px] font-semibold shadow-[0_0_24px_-6px_rgba(16,185,129,0.65)] hover:shadow-[0_0_32px_-4px_rgba(52,211,153,0.75)] transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Application</span>
            </button>
          </div>

          {/* Search, Filter, Sort & View Toggle Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 p-2 rounded-2xl bg-[rgba(13,20,32,0.72)] backdrop-blur-xl border border-white/[0.07]">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by role, company, or location..."
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-white/[0.03] border border-white/[0.06] focus:border-emerald-400/40 focus:bg-white/[0.05] text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F8FAFC]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Type Filter */}
              <label className="relative inline-flex items-center">
                <Filter className="w-3.5 h-3.5 text-teal-400/80 absolute left-2.5 pointer-events-none" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Filter by employment type"
                  className="h-9 pl-8 pr-7 rounded-xl bg-[#0D1420] border border-white/[0.08] hover:border-emerald-400/30 text-[12.5px] text-[#E2E8F0] outline-none cursor-pointer transition-colors"
                >
                  <option value="ALL">All types</option>
                  {EMPLOYMENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>

              {/* Sort */}
              <label className="relative inline-flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400/80 absolute left-2.5 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort applications"
                  className="h-9 pl-8 pr-7 rounded-xl bg-[#0D1420] border border-white/[0.08] hover:border-emerald-400/30 text-[12.5px] text-[#E2E8F0] outline-none cursor-pointer transition-colors"
                >
                  <option value="updated">Recently updated</option>
                  <option value="applied">Applied date</option>
                  <option value="company">Company A–Z</option>
                  <option value="title">Title A–Z</option>
                </select>
              </label>

              {/* Kanban / List Toggle */}
              <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setViewMode('kanban')}
                  className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-[12px] font-medium transition-all ${
                    viewMode === 'kanban'
                      ? 'bg-emerald-500/20 text-[#34D399] border border-emerald-400/30 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Kanban</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-[12px] font-medium transition-all ${
                    viewMode === 'list'
                      ? 'bg-emerald-500/20 text-[#34D399] border border-emerald-400/30 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>List</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Analytics Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {statCards.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="relative rounded-2xl p-4 bg-[rgba(20,30,43,0.65)] backdrop-blur-xl border border-white/[0.08] hover:border-emerald-400/30 transition-all duration-200 overflow-hidden group"
              >
                <div className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium text-[#94A3B8] truncate">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-[28px] font-bold tracking-[-0.03em] text-[#F8FAFC] tabular-nums leading-none">
                      {loading ? '—' : stat.value}
                    </p>
                  </div>
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${stat.iconClass}`}>
                    <Icon className="w-4 h-4" strokeWidth={1.9} />
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] text-[#64748B] truncate">{stat.sub}</p>
              </div>
            )
          })}
        </section>

        {/* API Error Banner */}
        {error && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-400/25 text-rose-200 text-[13px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchTracker}
              className="px-3 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-[12px] font-medium shrink-0 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Board / List Content */}
        {viewMode === 'kanban' ? (
          <>
            {/* Mobile single-column status selector */}
            <div className="md:hidden space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
                {COLUMNS.map((col) => {
                  const count = visibleApps.filter((a) => a.status === col.id).length
                  const active = mobileColumn === col.id
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setMobileColumn(col.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors ${
                        active
                          ? 'bg-emerald-500/20 text-[#34D399] border-emerald-400/35'
                          : 'bg-[#0D1420]/80 text-[#94A3B8] border-white/[0.08]'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${col.dot}`} />
                      <span>{col.title}</span>
                      <span className="text-[10.5px] opacity-80 tabular-nums">{count}</span>
                    </button>
                  )
                })}
              </div>
              {renderColumn(COLUMN_MAP[mobileColumn] || COLUMNS[0], true)}
            </div>

            {/* Desktop & Tablet horizontally scrollable Kanban board */}
            <div className="hidden md:flex overflow-x-auto gap-4 pb-4 snap-x scroll-smooth">
              {COLUMNS.map((col) => renderColumn(col, false))}
            </div>
          </>
        ) : (
          /* List View */
          <div className="rounded-2xl border border-white/[0.08] bg-[rgba(13,20,32,0.75)] backdrop-blur-xl overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-white/[0.03] animate-pulse" />
                ))}
              </div>
            ) : visibleApps.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <div className="w-11 h-11 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-3">
                  <Inbox className="w-5 h-5 text-[#64748B]" />
                </div>
                <p className="text-[14px] font-medium text-[#E2E8F0]">No applications yet</p>
                <p className="mt-1 text-[12.5px] text-[#64748B]">
                  {searchQuery || typeFilter !== 'ALL'
                    ? 'Try adjusting your search or filter.'
                    : 'Add your first role to start tracking progress.'}
                </p>
                <button
                  type="button"
                  onClick={() => openAddModal('APPLIED')}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/25 text-[12.5px] font-medium text-[#34D399] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add application
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                      <th className="py-3 px-4">Role & Company</th>
                      <th className="py-3 px-4">Location & Type</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Applied</th>
                      <th className="py-3 px-4">Updated</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {visibleApps.map((app) => {
                      const col = COLUMN_MAP[app.status] || COLUMNS[0]
                      return (
                        <tr
                          key={app.jobId}
                          className="hover:bg-emerald-500/[0.04] transition-colors group"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[11px] font-semibold text-emerald-200 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/20">
                                {getInitials(app.company)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-[#F8FAFC] truncate">
                                  {app.title}
                                </p>
                                <p className="text-[12px] text-[#94A3B8] truncate">{app.company}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[12px] text-[#94A3B8]">
                            <p className="truncate">{app.location || 'Remote'}</p>
                            <p className="text-[11px] text-[#64748B]">{TYPE_LABEL[app.type] || app.type}</p>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={app.status}
                              onChange={(e) => handleMoveStatus(app.jobId, e.target.value)}
                              aria-label={`Change status for ${app.title}`}
                              className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium border bg-[#0D1420] outline-none cursor-pointer ${col.badge}`}
                            >
                              {COLUMNS.map((c) => (
                                <option key={c.id} value={c.id} className="bg-[#0D1420] text-[#F8FAFC]">
                                  {c.title}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 text-[12px] text-[#94A3B8] tabular-nums">
                            {formatShortDate(app.appliedAt)}
                          </td>
                          <td className="py-3 px-4 text-[12px] text-[#94A3B8] tabular-nums">
                            {formatShortDate(app.updatedAt)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(app)}
                                title="Edit"
                                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(app.jobId)}
                                title="Delete"
                                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Application Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm anim-fade-in"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#0D1420]/95 backdrop-blur-2xl shadow-[0_28px_90px_rgba(0,0,0,0.7),0_0_40px_-14px_rgba(16,185,129,0.35)] overflow-hidden anim-scale-in"
          >
            <div className="h-[2px] w-full bg-gradient-to-r from-[#10B981] via-[#14B8A6] to-[#34D399]" />

            <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#F8FAFC]">
                  {editingItem ? 'Edit Application' : 'Add Application'}
                </h2>
                <p className="text-[12px] text-[#94A3B8] mt-0.5">
                  Changes are saved directly to your workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setModalOpen(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-white/[0.07] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Job title <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Frontend Software Engineer"
                    className="w-full h-9 px-3 rounded-xl bg-white/[0.04] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Company <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="e.g. Stripe"
                    className="w-full h-9 px-3 rounded-xl bg-white/[0.04] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Remote, India"
                    className="w-full h-9 px-3 rounded-xl bg-white/[0.04] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Employment type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl bg-[#0D1420] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] outline-none"
                  >
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Stage
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl bg-[#0D1420] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] outline-none"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                    Work mode
                  </label>
                  <select
                    value={formData.mode}
                    onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl bg-[#0D1420] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] outline-none"
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-medium text-[#94A3B8] mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Referral contact, interview dates, follow-up reminders..."
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.09] focus:border-emerald-400/50 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] outline-none resize-none transition-colors"
                />
                {formData.status === 'SAVED' && (
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Notes are stored once moved to Applied or a later stage.
                  </p>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-white/[0.07] flex items-center justify-end gap-2.5 bg-white/[0.015]">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="h-9 px-3.5 rounded-xl border border-white/[0.09] text-[12.5px] font-medium text-[#94A3B8] hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#10B981] to-[#14B8A6] hover:from-[#34D399] hover:to-[#14B8A6] text-[#04120E] text-[12.5px] font-semibold inline-flex items-center gap-1.5 shadow-[0_0_20px_-6px_rgba(16,185,129,0.65)] disabled:opacity-60 transition-all"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingItem ? 'Save changes' : 'Add application'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[100] flex items-center gap-2 px-3.5 py-2.5 rounded-xl border backdrop-blur-xl text-[12.5px] font-medium shadow-2xl anim-slide-down ${
            toast.variant === 'error'
              ? 'bg-rose-950/90 border-rose-400/35 text-rose-200'
              : 'bg-[#0D1420]/95 border-emerald-400/35 text-[#6EE7B7] shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}
