import { create } from 'zustand'
import api from '../services/api'

const initialAnalytics = {
  currentStreak: 0,
  longestStreak: 0,
  totalPracticeMin: 0,
  activeDays: 0,
  weeklyActivity: [],
  monthlyActivity: [],
  categoryActivity: {},
}

const getTodayKey = () => {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const usePracticeStore = create((set, get) => ({
  loading: false,
  initialized: false,
  error: '',
  toast: null,
  loadedForUserId: null,

  todayKey: getTodayKey(),
  progressMap: {},
  customProblems: [],
  dailyChallenges: [],
  bookmarks: [],
  analytics: initialAnalytics,

  clearToast: () => set({ toast: null }),
  showToast: (message, variant = 'success') => {
    set({ toast: { message, variant, id: Date.now() } })
    setTimeout(() => {
      const curr = get().toast
      if (curr?.message === message) set({ toast: null })
    }, 3200)
  },

  reset: () =>
    set({
      loading: false,
      initialized: false,
      error: '',
      loadedForUserId: null,
      progressMap: {},
      customProblems: [],
      dailyChallenges: [],
      bookmarks: [],
      analytics: initialAnalytics,
    }),

  loadPracticeState: async (userId, { force = false } = {}) => {
    const state = get()
    if (!force && state.initialized && state.loadedForUserId === userId) return
    set({ loading: true, error: '' })
    try {
      const res = await api.get('/practice/state')
      const data = res.data?.data
      if (data) {
        set({
          todayKey: data.todayKey || getTodayKey(),
          progressMap: data.progressMap || {},
          customProblems: data.customProblems || [],
          dailyChallenges: data.dailyChallenges || [],
          bookmarks: data.bookmarks || [],
          analytics: data.analytics || initialAnalytics,
          initialized: true,
          loadedForUserId: userId,
          loading: false,
        })
      }
    } catch (err) {
      set({
        loading: false,
        error: err.response?.data?.message || 'Unable to load practice progress from the server.',
      })
    }
  },

  refreshAnalytics: async () => {
    try {
      const res = await api.get('/practice/state')
      const data = res.data?.data
      if (data) {
        set({
          todayKey: data.todayKey || getTodayKey(),
          progressMap: data.progressMap || {},
          customProblems: data.customProblems || [],
          dailyChallenges: data.dailyChallenges || [],
          bookmarks: data.bookmarks || [],
          analytics: data.analytics || initialAnalytics,
        })
      }
    } catch {
      // Non-fatal silent refresh
    }
  },

  updateProblemProgress: async (problemId, patch) => {
    const prevMap = get().progressMap
    const existing = prevMap[problemId] || {
      problemId,
      status: 'UNSOLVED',
      isBookmarked: false,
      needsRevision: false,
      note: '',
      insight: '',
      timeSpentMin: 0,
      revisionCount: 0,
      lastAttemptedAt: null,
      solvedAt: null,
      lastRevisedAt: null,
    }

    const optimistic = {
      ...existing,
      ...patch,
      ...(patch.status && patch.status !== 'UNSOLVED'
        ? { lastAttemptedAt: new Date().toISOString() }
        : {}),
      ...(patch.addMinutes
        ? { timeSpentMin: (existing.timeSpentMin || 0) + Number(patch.addMinutes) }
        : {}),
    }

    set({ progressMap: { ...prevMap, [problemId]: optimistic } })

    try {
      const res = await api.put(`/practice/problems/${encodeURIComponent(problemId)}`, patch)
      if (res.data?.data) {
        set((s) => ({
          progressMap: { ...s.progressMap, [problemId]: res.data.data },
        }))
      }
      if (patch.status || patch.addMinutes) {
        get().refreshAnalytics()
      }
      return true
    } catch (err) {
      set({ progressMap: prevMap })
      get().showToast(err.response?.data?.message || 'Failed to save progress', 'error')
      return false
    }
  },

  markProblemRevised: async (problemId, { minutes = 10, keepFlagged = false } = {}) => {
    try {
      const res = await api.post(`/practice/problems/${encodeURIComponent(problemId)}/revise`, {
        minutes,
        keepFlagged,
      })
      if (res.data?.data) {
        set((s) => ({
          progressMap: { ...s.progressMap, [problemId]: res.data.data },
        }))
      }
      get().showToast('Revision logged')
      get().refreshAnalytics()
      return true
    } catch (err) {
      get().showToast(err.response?.data?.message || 'Failed to log revision', 'error')
      return false
    }
  },

  addCustomProblem: async (payload) => {
    try {
      const res = await api.post('/practice/custom', payload)
      const created = res.data?.data
      if (created) {
        set((s) => ({ customProblems: [created, ...s.customProblems] }))
        get().showToast('Problem added')
      }
      return created
    } catch (err) {
      get().showToast(err.response?.data?.message || 'Failed to add problem', 'error')
      return null
    }
  },

  editCustomProblem: async (id, payload) => {
    try {
      const res = await api.patch(`/practice/custom/${encodeURIComponent(id)}`, payload)
      const updated = res.data?.data
      if (updated) {
        set((s) => ({
          customProblems: s.customProblems.map((p) => (p.id === id ? updated : p)),
        }))
        get().showToast('Problem updated')
      }
      return updated
    } catch (err) {
      get().showToast(err.response?.data?.message || 'Failed to update problem', 'error')
      return null
    }
  },

  deleteCustomProblem: async (id) => {
    const prevCustom = get().customProblems
    const prevMap = get().progressMap
    set({
      customProblems: prevCustom.filter((p) => p.id !== id),
      progressMap: Object.fromEntries(Object.entries(prevMap).filter(([k]) => k !== id)),
    })
    try {
      await api.delete(`/practice/custom/${encodeURIComponent(id)}`)
      get().showToast('Problem deleted')
      return true
    } catch (err) {
      set({ customProblems: prevCustom, progressMap: prevMap })
      get().showToast(err.response?.data?.message || 'Failed to delete problem', 'error')
      return false
    }
  },

  toggleDailyChallenge: async (dateKey, problemId, completed) => {
    try {
      await api.post('/practice/daily/complete', {
        dateKey,
        problemId,
        completed,
        minutes: completed ? 15 : 0,
      })
      get().showToast(completed ? 'Daily challenge completed!' : 'Daily challenge unchecked')
      await get().refreshAnalytics()
      return true
    } catch (err) {
      get().showToast(err.response?.data?.message || 'Failed to update challenge', 'error')
      return false
    }
  },

  upsertBookmark: async (payload) => {
    const prev = get().bookmarks
    const idx = prev.findIndex(
      (b) => b.itemType === payload.itemType && b.itemKey === payload.itemKey
    )
    const optimistic = {
      ...(idx >= 0 ? prev[idx] : { isBookmarked: false, needsRevision: false, completed: false, note: '' }),
      ...payload,
    }
    const next = idx >= 0 ? prev.map((b, i) => (i === idx ? optimistic : b)) : [...prev, optimistic]
    set({ bookmarks: next })

    try {
      const res = await api.put('/practice/bookmarks', payload)
      if (res.data?.data) {
        set((s) => {
          const i = s.bookmarks.findIndex(
            (b) => b.itemType === payload.itemType && b.itemKey === payload.itemKey
          )
          return {
            bookmarks: i >= 0
              ? s.bookmarks.map((b, idx2) => (idx2 === i ? res.data.data : b))
              : [...s.bookmarks, res.data.data],
          }
        })
      }
      if (payload.completed) get().refreshAnalytics()
      return true
    } catch (err) {
      set({ bookmarks: prev })
      get().showToast(err.response?.data?.message || 'Failed to save item', 'error')
      return false
    }
  },

  logActivity: async (payload) => {
    try {
      await api.post('/practice/activity', payload)
      get().refreshAnalytics()
    } catch {
      // Non-fatal
    }
  },
}))

export default usePracticeStore
