import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUp,
  Briefcase,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  Compass,
  FileText,
  Sparkles,
  X
} from 'lucide-react'
import useAuthStore from '../../stores/authStore'
import useQuizStore from '../../stores/quizStore'
import { getStudentProfile } from '../../services/mockData'

// Minimal signal bars matching calm issue-tracker priority indicators
const PriorityBars = ({ level = 'medium' }) => {
  const activeCount = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  const barColor =
    level === 'high'
      ? 'bg-amber-500 dark:bg-amber-400'
      : level === 'medium'
        ? 'bg-zinc-500 dark:bg-[#9ea3ac]'
        : 'bg-zinc-400 dark:bg-[#6b7078]'

  return (
    <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={`w-[2.5px] rounded-[1px] ${
            bar <= activeCount ? barColor : 'bg-zinc-200 dark:bg-white/[0.12]'
          }`}
          style={{ height: `${bar * 3 + 2}px` }}
        />
      ))}
    </span>
  )
}

const MetricBar = ({ label, value, caption }) => (
  <div className="space-y-2.5">
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-[12px] font-medium text-zinc-700 dark:text-[#d4d4d8]">{label}</span>
      <span className="text-[13px] font-semibold text-zinc-900 dark:text-[#f4f4f5] tabular-nums">
        {value}%
      </span>
    </div>
    <div className="h-[5px] w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
      <div
        className="h-full rounded-full bg-zinc-800 dark:bg-[#d4d4d8] transition-all duration-500 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
    {caption && (
      <p className="text-[11px] text-zinc-500 dark:text-[#6b7078]">{caption}</p>
    )}
  </div>
)

export default function StudentDashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [showResources, setShowResources] = useState(true)
  const [composerOpen, setComposerOpen] = useState(false)
  const [composerText, setComposerText] = useState('')
  const { completedParts = {}, revisionQueue = [] } = useQuizStore()

  useEffect(() => {
    setProfile(getStudentProfile())
  }, [])

  const completedCount = Object.keys(completedParts).length
  const wrongCount = revisionQueue.length

  const tasks = [
    completedCount === 0
      ? {
          id: 'aptitude',
          title: 'Take a baseline aptitude practice set',
          meta: 'Practice · ~15 min',
          priority: 'high',
          priorityLabel: 'High',
          status: 'todo',
          link: '/student/practice',
        }
      : {
          id: 'aptitude',
          title: 'Keep momentum with your next aptitude set',
          meta: `${completedCount} ${completedCount === 1 ? 'set' : 'sets'} done`,
          priority: 'medium',
          priorityLabel: 'Medium',
          status: 'in_progress',
          link: '/student/practice',
        },
    wrongCount > 0
      ? {
          id: 'review',
          title: `Review ${wrongCount} incorrect ${wrongCount === 1 ? 'answer' : 'answers'}`,
          meta: 'Revision queue',
          priority: 'high',
          priorityLabel: 'High',
          status: 'todo',
          link: '/student/practice',
        }
      : {
          id: 'mock',
          title: 'Run an AI mock interview session',
          meta: 'Speaking & structure',
          priority: 'medium',
          priorityLabel: 'Medium',
          status: 'todo',
          link: '/student/practice',
        },
    {
      id: 'skills',
      title: 'Refine skills and target role preferences',
      meta: 'Profile',
      priority: 'medium',
      priorityLabel: 'Medium',
      status: 'todo',
      link: '/student/profile',
    },
    {
      id: 'jobs',
      title: 'Check open engineering roles matching your profile',
      meta: 'Opportunities',
      priority: 'low',
      priorityLabel: 'Low',
      status: 'todo',
      link: '/student/jobs',
    },
  ]

  const allJobs = [
    { role: 'Software Engineer', company: 'Google', monogram: 'G', location: 'San Francisco, CA', match: 92 },
    { role: 'Frontend Developer', company: 'Stripe', monogram: 'S', location: 'Remote', match: 88 },
    { role: 'Full Stack Intern', company: 'Microsoft', monogram: 'M', location: 'Seattle, WA', match: 85 },
    { role: 'Data Scientist', company: 'Amazon', monogram: 'A', location: 'Seattle, WA', match: 80 },
    { role: 'Backend Developer', company: 'Netflix', monogram: 'N', location: 'Remote', match: 89 },
  ]

  const matchedJobs = profile?.preferredRoles?.length > 0
    ? allJobs.filter((j) => profile.preferredRoles.includes(j.role)).slice(0, 4)
    : allJobs.slice(0, 4)

  const totalCorrect = Object.values(completedParts).reduce((acc, p) => acc + (p.score || 0), 0)
  const totalQuestions = Object.values(completedParts).reduce((acc, p) => acc + (p.total || 0), 0)
  const technicalScore = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 68
  const communicationScore = profile ? 81 : 0
  const problemSolvingScore = totalQuestions > 0 ? Math.min(100, technicalScore + 12) : 74

  const targetRole = profile?.targetRole || 'Software Engineer'
  const readinessScore = profile?.placementReadinessScore || 85
  const emailHandle = (user?.email || 'student').split('@')[0]
  const displayOwner =
    profile?.firstName && profile.firstName !== 'Test'
      ? `${profile.firstName}${profile.lastName ? ' ' + profile.lastName : ''}`
      : emailHandle

  const profileChecks = [
    {
      label: 'Basic info',
      done: Boolean(profile?.firstName && profile?.lastName && profile?.phone && profile?.location),
    },
    {
      label: 'Skills',
      done: Boolean(profile?.skills && profile.skills.length > 0),
    },
    {
      label: 'Career goals',
      done: Boolean(profile?.targetRole && profile?.cgpa && profile?.graduationYear),
    },
  ]

  const completionFields = [
    profile?.firstName,
    profile?.lastName,
    profile?.phone,
    profile?.location,
    profile?.targetRole,
    profile?.cgpa,
    profile?.graduationYear,
    profile?.skills?.length > 0,
  ]
  const completedFieldCount = completionFields.filter(Boolean).length
  const completionPercentage = profile
    ? Math.round((completedFieldCount / completionFields.length) * 100)
    : 0

  const resources = [
    { label: 'Resume & ATS', icon: FileText, path: '/student/resumes' },
    { label: 'Study notes', icon: BookOpen, path: '/student/notes' },
    { label: 'Saved roles', icon: Bookmark, path: '/student/saved' },
    { label: 'Practice sets', icon: Code2, path: '/student/practice' },
  ]

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Focus' },
    { id: 'opportunities', label: 'Opportunities' },
    { id: 'prep', label: 'Readiness' },
  ]

  const submitPrompt = (e) => {
    e.preventDefault()
    setComposerOpen(false)
    setComposerText('')
    navigate('/student/navigator')
  }

  return (
    <div className="max-w-[980px] mx-auto pb-20">

      {/* Top View Tabs Row (Linear style) */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-7 px-3 rounded-full text-[12px] font-medium transition-colors border ${
                  active
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white/[0.11] dark:text-[#f4f4f5] dark:border-white/[0.12]'
                    : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-900 hover:bg-zinc-100 dark:text-[#8a8f98] dark:hover:text-[#e4e4e7] dark:hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/student/practice"
            className="h-7 px-2.5 rounded-full border border-zinc-200 dark:border-white/[0.09] bg-white dark:bg-white/[0.03] hover:bg-zinc-50 dark:hover:bg-white/[0.06] text-[12px] font-medium text-zinc-700 dark:text-[#d4d4d8] inline-flex items-center gap-1.5 transition-colors"
          >
            <Code2 className="w-3.5 h-3.5 text-zinc-400 dark:text-[#8a8f98]" />
            <span>Practice</span>
          </Link>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="h-7 px-2.5 rounded-full border border-zinc-200 dark:border-white/[0.09] bg-zinc-50 dark:bg-white/[0.04] hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-[12px] font-medium text-zinc-800 dark:text-[#e4e4e7] inline-flex items-center gap-1.5 transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Navigator</span>
          </button>
        </div>
      </div>

      {/* Editorial Document Header */}
      <header className="mb-8">
        <div className="w-9 h-9 rounded-[8px] bg-teal-500/10 dark:bg-[#112628] border border-teal-500/20 dark:border-teal-400/20 flex items-center justify-center mb-4">
          <Briefcase className="w-[18px] h-[18px] text-teal-600 dark:text-teal-300" strokeWidth={1.75} />
        </div>

        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-zinc-950 dark:text-[#f4f4f5] leading-tight">
          {targetRole}
        </h1>
        <p className="mt-1.5 text-[14px] text-zinc-500 dark:text-[#8a8f98] leading-relaxed">
          Entry-level placement track — prep progress, open roles, and what to tackle next.
        </p>

        {/* Inline Metadata Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-zinc-600 dark:text-[#9ea3ac]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-medium text-zinc-800 dark:text-[#e4e4e7]">Actively preparing</span>
          </span>

          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <PriorityBars level="high" />
            <span>Score <strong className="font-medium text-zinc-900 dark:text-[#f4f4f5]">{readinessScore}</strong>/100</span>
          </span>

          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078]" />
            <span>Profile <strong className="font-medium text-zinc-900 dark:text-[#f4f4f5]">{completionPercentage}%</strong></span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-zinc-200 dark:bg-white/[0.1] inline-flex items-center justify-center text-[9px] font-medium text-zinc-700 dark:text-[#e4e4e7]">
              {displayOwner.charAt(0).toUpperCase()}
            </span>
            <span className="text-zinc-600 dark:text-[#b4b8c0]">{displayOwner}</span>
          </span>
        </div>

        {/* Collapsible Resources Row */}
        <div className="mt-6 pt-5 border-t border-zinc-200/70 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => setShowResources((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-[#6b7078] hover:text-zinc-800 dark:hover:text-[#a1a1aa] transition-colors mb-2.5"
          >
            <span>Resources</span>
            {showResources ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </button>

          {showResources && (
            <div className="flex flex-wrap items-center gap-2">
              {resources.map(({ label, icon: Icon, path }) => (
                <Link
                  key={path}
                  to={path}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-[12px] text-zinc-600 dark:text-[#a1a6ae] bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-[#f4f4f5] border border-zinc-200/80 dark:border-white/[0.06] transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-zinc-400 dark:text-[#6b7078]" strokeWidth={1.75} />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Content Sections */}
      <div className="space-y-8">

        {/* Focus / Next Up (Issue-list style) */}
        {(activeTab === 'overview' || activeTab === 'tasks') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-medium text-zinc-900 dark:text-[#f4f4f5]">
                  Up next
                </h2>
                <span className="text-[12px] text-zinc-400 dark:text-[#6b7078] tabular-nums">
                  {tasks.length}
                </span>
              </div>
              <Link
                to="/student/practice"
                className="text-[12px] text-zinc-500 dark:text-[#6b7078] hover:text-zinc-900 dark:hover:text-[#d4d4d8] transition-colors inline-flex items-center gap-1"
              >
                Open practice
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] divide-y divide-zinc-200/70 dark:divide-white/[0.05] overflow-hidden">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  to={task.link}
                  className="group flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {task.status === 'in_progress' ? (
                      <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-amber-500 flex items-center justify-center shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      </span>
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-zinc-300 dark:text-[#4b4f56] group-hover:text-zinc-500 dark:group-hover:text-[#8a8f98] shrink-0" strokeWidth={1.8} />
                    )}

                    <div className="min-w-0">
                      <p className="text-[13px] text-zinc-800 dark:text-[#e4e4e7] group-hover:text-zinc-950 dark:group-hover:text-white truncate">
                        {task.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline text-[11px] text-zinc-400 dark:text-[#6b7078]">
                      {task.meta}
                    </span>
                    <span className="inline-flex items-center gap-1.5 w-[68px] text-[11px] text-zinc-500 dark:text-[#8a8f98]">
                      <PriorityBars level={task.priority} />
                      <span>{task.priorityLabel}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-300 dark:text-[#4b4f56] group-hover:text-zinc-700 dark:group-hover:text-[#d4d4d8] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Two-column editorial split: Opportunities + Profile */}
        {(activeTab === 'overview' || activeTab === 'opportunities') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className={activeTab === 'opportunities' ? 'lg:col-span-12 space-y-3' : 'lg:col-span-8 space-y-3'}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-medium text-zinc-900 dark:text-[#f4f4f5]">
                    Matched roles
                  </h2>
                  <span className="text-[12px] text-zinc-400 dark:text-[#6b7078] tabular-nums">
                    Top 15%
                  </span>
                </div>
                <Link
                  to="/student/jobs"
                  className="text-[12px] text-zinc-500 dark:text-[#6b7078] hover:text-zinc-900 dark:hover:text-[#d4d4d8] transition-colors inline-flex items-center gap-1"
                >
                  View all
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] divide-y divide-zinc-200/70 dark:divide-white/[0.05] overflow-hidden">
                {matchedJobs.map((job) => (
                  <Link
                    key={`${job.company}-${job.role}`}
                    to="/student/jobs"
                    className="group flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-[6px] bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200/80 dark:border-white/[0.06] flex items-center justify-center text-[11px] font-semibold text-zinc-700 dark:text-[#d4d4d8] shrink-0">
                        {job.monogram}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-zinc-800 dark:text-[#e4e4e7] group-hover:text-zinc-950 dark:group-hover:text-white truncate">
                          {job.role}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-[#6b7078] truncate">
                          {job.company} · {job.location}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {job.match}% match
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-300 dark:text-[#4b4f56] group-hover:text-zinc-600 dark:group-hover:text-[#a1a1aa] transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {activeTab === 'overview' && (
              <section className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-medium text-zinc-900 dark:text-[#f4f4f5]">
                    Profile
                  </h2>
                  <Link
                    to="/student/profile"
                    className="text-[12px] text-zinc-500 dark:text-[#6b7078] hover:text-zinc-900 dark:hover:text-[#d4d4d8] transition-colors"
                  >
                    Edit
                  </Link>
                </div>

                <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] p-4 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[28px] font-semibold tracking-[-0.03em] text-zinc-950 dark:text-[#f4f4f5] tabular-nums leading-none">
                      {completionPercentage}%
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-[#6b7078]">
                      complete
                    </span>
                  </div>

                  <div className="h-[4px] w-full rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {profileChecks.map((item) => (
                      <div key={item.label} className="flex items-center justify-between text-[12px]">
                        <span className="inline-flex items-center gap-2 text-zinc-700 dark:text-[#c7cad1]">
                          {item.done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-zinc-300 dark:text-[#4b4f56] shrink-0" />
                          )}
                          {item.label}
                        </span>
                        <span className="text-[11px] text-zinc-400 dark:text-[#6b7078]">
                          {item.done ? 'Done' : 'Missing'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* Interview Readiness Breakdown */}
        {(activeTab === 'overview' || activeTab === 'prep') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-medium text-zinc-900 dark:text-[#f4f4f5]">
                Interview readiness
              </h2>
              <div className="flex items-center gap-4 text-[11px] text-zinc-500 dark:text-[#6b7078]">
                <span className="hidden sm:inline-flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  Last practiced {totalQuestions > 0 ? 'recently' : 'not yet'}
                </span>
                <span className="tabular-nums">
                  {completedCount} {completedCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>
            </div>

            <div className="rounded-[10px] border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111215] p-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                <MetricBar
                  label="Communication"
                  value={communicationScore}
                  caption="Clarity and structured answers"
                />
                <MetricBar
                  label="Technical"
                  value={technicalScore}
                  caption={totalQuestions > 0 ? `Based on ${totalQuestions} answered questions` : 'Core CS and coding fundamentals'}
                />
                <MetricBar
                  label="Problem solving"
                  value={problemSolvingScore}
                  caption="Approaches and edge-case thinking"
                />
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Floating Navigator Composer (Linear Agent-style) */}
      {composerOpen && (
        <form
          onSubmit={submitPrompt}
          className="fixed bottom-5 right-5 z-50 w-[min(440px,calc(100vw-2.5rem))] rounded-[12px] border border-zinc-200 dark:border-white/[0.11] bg-white dark:bg-[#141518] shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden anim-scale-in"
        >
          <div className="flex items-center justify-between px-3.5 h-10 border-b border-zinc-200/80 dark:border-white/[0.06]">
            <div className="flex items-center gap-2 text-[12px]">
              <span className="px-2 py-0.5 rounded-[5px] bg-zinc-100 dark:bg-white/[0.07] text-zinc-700 dark:text-[#d4d4d8] font-medium inline-flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                Navigator
              </span>
              <span className="text-zinc-400 dark:text-[#6b7078] truncate">
                {targetRole}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="p-1 rounded-[5px] text-zinc-400 hover:text-zinc-800 dark:text-[#6b7078] dark:hover:text-[#e4e4e7] transition-colors"
              aria-label="Close navigator"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5">
            <textarea
              rows={2}
              autoFocus
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              placeholder="Ask for a study plan, mock prompt, or role advice..."
              className="w-full resize-none bg-transparent text-[13px] text-zinc-900 dark:text-[#f4f4f5] placeholder:text-zinc-400 dark:placeholder:text-[#6b7078] focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submitPrompt(e)
                }
              }}
            />

            <div className="mt-2 pt-2.5 border-t border-zinc-100 dark:border-white/[0.05] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                {['Plan my week', 'Mock interview'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setComposerText(chip)}
                    className="px-2 py-1 rounded-[5px] text-[11px] text-zinc-500 dark:text-[#8a8f98] hover:text-zinc-900 dark:hover:text-[#e4e4e7] bg-zinc-100/80 dark:bg-white/[0.04] hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                aria-label="Open Navigator"
                className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-[#f4f4f5] text-white dark:text-[#0b0c0e] flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
              >
                <ArrowUp className="w-3.5 h-3.5" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
