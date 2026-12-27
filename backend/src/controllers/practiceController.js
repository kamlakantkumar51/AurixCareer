import prisma from '../config/db.js'

const VALID_STATUSES = ['UNSOLVED', 'ATTEMPTED', 'SOLVED']
const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard']
const VALID_CATEGORIES = ['DSA', 'DBMS', 'SQL', 'CN', 'OOPS', 'OS', 'COA', 'APTITUDE', 'LANGUAGE']
const VALID_ACTIONS = ['SOLVED', 'ATTEMPTED', 'REVISED', 'QUIZ_COMPLETED', 'DAILY_CHALLENGE']
const VALID_ITEM_TYPES = ['CS_TOPIC', 'LANG_QUESTION', 'COMPANY_PREP']

const toDateKey = (date = new Date()) => {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const computeStreaks = (dateKeysSet, todayKey = toDateKey()) => {
  if (dateKeysSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 }
  }

  // Current streak: walk backwards from today (or yesterday if not practiced yet today)
  let currentStreak = 0
  const cursor = new Date(`${todayKey}T00:00:00`)
  if (!dateKeysSet.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (dateKeysSet.has(toDateKey(cursor))) {
    currentStreak++
    cursor.setDate(cursor.getDate() - 1)
  }

  // Longest streak across all recorded dates
  const sorted = [...dateKeysSet].sort()
  let longestStreak = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`)
    const curr = new Date(`${sorted[i]}T00:00:00`)
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24))
    if (diffDays === 1) {
      run++
      if (run > longestStreak) longestStreak = run
    } else if (diffDays > 1) {
      run = 1
    }
  }

  return { currentStreak, longestStreak }
}

const buildDateRangeSeries = (logs, days, todayKey = toDateKey()) => {
  const byDate = {}
  logs.forEach((log) => {
    if (!byDate[log.dateKey]) {
      byDate[log.dateKey] = { count: 0, solved: 0, minutes: 0 }
    }
    byDate[log.dateKey].count += 1
    if (log.action === 'SOLVED' || log.action === 'DAILY_CHALLENGE') {
      byDate[log.dateKey].solved += 1
    }
    byDate[log.dateKey].minutes += log.minutes || 0
  })

  const series = []
  const end = new Date(`${todayKey}T00:00:00`)
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end)
    d.setDate(d.getDate() - i)
    const key = toDateKey(d)
    const entry = byDate[key] || { count: 0, solved: 0, minutes: 0 }
    series.push({
      dateKey: key,
      label: d.toLocaleDateString('en-US', days <= 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' }),
      activities: entry.count,
      solved: entry.solved,
      minutes: entry.minutes,
    })
  }
  return series
}

const parseCompanyTags = (raw) => {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const formatCustomProblem = (p) => ({
  id: `custom-${p.id}`,
  customDbId: p.id,
  name: p.title,
  link: p.link,
  difficulty: p.difficulty,
  topic: p.topic,
  platform: p.platform || 'Custom',
  companies: parseCompanyTags(p.companyTags),
  isCustom: true,
  createdAt: p.createdAt,
})

const getProfileOr404 = async (userId, res) => {
  const profile = await prisma.studentProfile.findUnique({ where: { userId } })
  if (!profile) {
    res.status(404).json({ success: false, message: 'Student profile not found' })
    return null
  }
  return profile
}

// @desc    Get full practice workspace state & real computed analytics
// @route   GET /api/practice/state
// @access  Private (Student)
export const getPracticeState = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const [progressRows, customRows, dailyRows, bookmarkRows, logRows] = await Promise.all([
      prisma.practiceProblemProgress.findMany({
        where: { studentProfileId: profile.id },
      }),
      prisma.customPracticeProblem.findMany({
        where: { studentProfileId: profile.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.dailyChallengeProgress.findMany({
        where: { studentProfileId: profile.id },
        orderBy: { dateKey: 'desc' },
        take: 60,
      }),
      prisma.practiceTopicBookmark.findMany({
        where: { studentProfileId: profile.id },
      }),
      prisma.practiceActivityLog.findMany({
        where: { studentProfileId: profile.id },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
    ])

    const progressMap = {}
    let problemMinutes = 0
    progressRows.forEach((row) => {
      problemMinutes += row.timeSpentMin || 0
      progressMap[row.problemId] = {
        problemId: row.problemId,
        status: row.status,
        isBookmarked: row.isBookmarked,
        needsRevision: row.needsRevision,
        note: row.note || '',
        insight: row.insight || '',
        timeSpentMin: row.timeSpentMin || 0,
        revisionCount: row.revisionCount || 0,
        lastAttemptedAt: row.lastAttemptedAt,
        solvedAt: row.solvedAt,
        lastRevisedAt: row.lastRevisedAt,
      }
    })

    const activeDateKeys = new Set()
    let logMinutes = 0
    const categoryActivity = {}
    logRows.forEach((l) => {
      activeDateKeys.add(l.dateKey)
      logMinutes += l.minutes || 0
      categoryActivity[l.category] = (categoryActivity[l.category] || 0) + 1
    })
    dailyRows.forEach((d) => {
      if (d.completed) activeDateKeys.add(d.dateKey)
    })

    const todayKey = toDateKey()
    const { currentStreak, longestStreak } = computeStreaks(activeDateKeys, todayKey)
    const weeklyActivity = buildDateRangeSeries(logRows, 7, todayKey)
    const monthlyActivity = buildDateRangeSeries(logRows, 30, todayKey)

    res.json({
      success: true,
      data: {
        todayKey,
        progressMap,
        customProblems: customRows.map(formatCustomProblem),
        dailyChallenges: dailyRows,
        bookmarks: bookmarkRows,
        analytics: {
          currentStreak,
          longestStreak,
          totalPracticeMin: Math.max(problemMinutes, logMinutes),
          activeDays: activeDateKeys.size,
          weeklyActivity,
          monthlyActivity,
          categoryActivity,
        },
      },
    })
  } catch (error) {
    console.error('getPracticeState error:', error)
    res.status(500).json({ success: false, message: 'Failed to load practice workspace' })
  }
}

// @desc    Upsert progress/notes/bookmark/revision for a DSA problem
// @route   PUT /api/practice/problems/:problemId
// @access  Private (Student)
export const upsertProblemProgress = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const { problemId } = req.params
    const { status, isBookmarked, needsRevision, note, insight, timeSpentMin, addMinutes } = req.body

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid problem status' })
    }

    const existing = await prisma.practiceProblemProgress.findUnique({
      where: {
        studentProfileId_problemId: {
          studentProfileId: profile.id,
          problemId,
        },
      },
    })

    const now = new Date()
    const nextStatus = status ?? existing?.status ?? 'UNSOLVED'
    const parsedTime =
      timeSpentMin !== undefined
        ? Math.max(0, parseInt(timeSpentMin, 10) || 0)
        : (existing?.timeSpentMin || 0) + Math.max(0, parseInt(addMinutes, 10) || 0)

    const shouldUpdateAttempt = status !== undefined && status !== 'UNSOLVED'
    const shouldSetSolved = status === 'SOLVED' && existing?.status !== 'SOLVED'

    const saved = await prisma.practiceProblemProgress.upsert({
      where: {
        studentProfileId_problemId: {
          studentProfileId: profile.id,
          problemId,
        },
      },
      update: {
        ...(status !== undefined ? { status: nextStatus } : {}),
        ...(isBookmarked !== undefined ? { isBookmarked: Boolean(isBookmarked) } : {}),
        ...(needsRevision !== undefined ? { needsRevision: Boolean(needsRevision) } : {}),
        ...(note !== undefined ? { note: String(note) } : {}),
        ...(insight !== undefined ? { insight: String(insight) } : {}),
        timeSpentMin: parsedTime,
        ...(shouldUpdateAttempt ? { lastAttemptedAt: now } : {}),
        ...(shouldSetSolved ? { solvedAt: now } : status === 'UNSOLVED' ? { solvedAt: null } : {}),
      },
      create: {
        studentProfileId: profile.id,
        problemId,
        status: nextStatus,
        isBookmarked: Boolean(isBookmarked),
        needsRevision: Boolean(needsRevision),
        note: note !== undefined ? String(note) : '',
        insight: insight !== undefined ? String(insight) : '',
        timeSpentMin: parsedTime,
        lastAttemptedAt: shouldUpdateAttempt ? now : null,
        solvedAt: nextStatus === 'SOLVED' ? now : null,
      },
    })

    // Record real activity log when user actually attempts/solves or logs minutes
    const minutesAdded = Math.max(0, parseInt(addMinutes, 10) || 0)
    if (shouldSetSolved || (shouldUpdateAttempt && existing?.status !== status) || minutesAdded > 0) {
      await prisma.practiceActivityLog.create({
        data: {
          studentProfileId: profile.id,
          dateKey: toDateKey(now),
          category: 'DSA',
          action: shouldSetSolved ? 'SOLVED' : 'ATTEMPTED',
          minutes: minutesAdded,
          problemId,
        },
      })
    }

    res.json({ success: true, data: saved })
  } catch (error) {
    console.error('upsertProblemProgress error:', error)
    res.status(500).json({ success: false, message: 'Failed to save problem progress' })
  }
}

// @desc    Mark a problem as revised (increments revision count & logs activity)
// @route   POST /api/practice/problems/:problemId/revise
// @access  Private (Student)
export const markProblemRevised = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const { problemId } = req.params
    const now = new Date()

    const saved = await prisma.practiceProblemProgress.upsert({
      where: {
        studentProfileId_problemId: {
          studentProfileId: profile.id,
          problemId,
        },
      },
      update: {
        revisionCount: { increment: 1 },
        lastRevisedAt: now,
        lastAttemptedAt: now,
        needsRevision: Boolean(req.body?.keepFlagged),
      },
      create: {
        studentProfileId: profile.id,
        problemId,
        status: 'ATTEMPTED',
        revisionCount: 1,
        lastRevisedAt: now,
        lastAttemptedAt: now,
        needsRevision: Boolean(req.body?.keepFlagged),
      },
    })

    await prisma.practiceActivityLog.create({
      data: {
        studentProfileId: profile.id,
        dateKey: toDateKey(now),
        category: 'DSA',
        action: 'REVISED',
        minutes: Math.max(0, parseInt(req.body?.minutes, 10) || 0),
        problemId,
      },
    })

    res.json({ success: true, data: saved })
  } catch (error) {
    console.error('markProblemRevised error:', error)
    res.status(500).json({ success: false, message: 'Failed to log revision' })
  }
}

// @desc    Create a custom DSA problem
// @route   POST /api/practice/custom
// @access  Private (Student)
export const createCustomProblem = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const { name, link, difficulty, topic, platform, companies } = req.body
    if (!name?.trim() || !link?.trim()) {
      return res.status(400).json({ success: false, message: 'Problem name and URL are required' })
    }

    const safeDifficulty = VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'Medium'
    const tagsArray = Array.isArray(companies)
      ? companies.map((c) => String(c).trim()).filter(Boolean)
      : typeof companies === 'string'
        ? companies.split(',').map((c) => c.trim()).filter(Boolean)
        : []

    const created = await prisma.customPracticeProblem.create({
      data: {
        studentProfileId: profile.id,
        title: name.trim(),
        link: link.trim(),
        difficulty: safeDifficulty,
        topic: topic?.trim() || 'General',
        platform: platform?.trim() || 'Custom',
        companyTags: JSON.stringify(tagsArray),
      },
    })

    res.status(201).json({ success: true, data: formatCustomProblem(created) })
  } catch (error) {
    console.error('createCustomProblem error:', error)
    res.status(500).json({ success: false, message: 'Failed to create problem' })
  }
}

// @desc    Update a custom DSA problem
// @route   PATCH /api/practice/custom/:id
// @access  Private (Student)
export const updateCustomProblem = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const rawId = req.params.id.replace(/^custom-/, '')
    const existing = await prisma.customPracticeProblem.findFirst({
      where: { id: rawId, studentProfileId: profile.id },
    })
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Custom problem not found' })
    }

    const { name, link, difficulty, topic, platform, companies } = req.body
    const tagsArray =
      companies === undefined
        ? undefined
        : Array.isArray(companies)
          ? companies.map((c) => String(c).trim()).filter(Boolean)
          : String(companies)
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)

    const updated = await prisma.customPracticeProblem.update({
      where: { id: existing.id },
      data: {
        ...(name !== undefined ? { title: name.trim() } : {}),
        ...(link !== undefined ? { link: link.trim() } : {}),
        ...(difficulty && VALID_DIFFICULTIES.includes(difficulty) ? { difficulty } : {}),
        ...(topic !== undefined ? { topic: topic.trim() || 'General' } : {}),
        ...(platform !== undefined ? { platform: platform.trim() || 'Custom' } : {}),
        ...(tagsArray !== undefined ? { companyTags: JSON.stringify(tagsArray) } : {}),
      },
    })

    res.json({ success: true, data: formatCustomProblem(updated) })
  } catch (error) {
    console.error('updateCustomProblem error:', error)
    res.status(500).json({ success: false, message: 'Failed to update problem' })
  }
}

// @desc    Delete a custom DSA problem
// @route   DELETE /api/practice/custom/:id
// @access  Private (Student)
export const deleteCustomProblem = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const rawId = req.params.id.replace(/^custom-/, '')
    const existing = await prisma.customPracticeProblem.findFirst({
      where: { id: rawId, studentProfileId: profile.id },
    })
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Custom problem not found' })
    }

    await prisma.$transaction([
      prisma.practiceProblemProgress.deleteMany({
        where: { studentProfileId: profile.id, problemId: `custom-${existing.id}` },
      }),
      prisma.customPracticeProblem.delete({ where: { id: existing.id } }),
    ])

    res.json({ success: true, message: 'Custom problem deleted' })
  } catch (error) {
    console.error('deleteCustomProblem error:', error)
    res.status(500).json({ success: false, message: 'Failed to delete problem' })
  }
}

// @desc    Mark/toggle daily coding challenge completion
// @route   POST /api/practice/daily/complete
// @access  Private (Student)
export const completeDailyChallenge = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const dateKey = req.body?.dateKey || toDateKey()
    const problemId = req.body?.problemId
    const completed = req.body?.completed !== undefined ? Boolean(req.body.completed) : true

    if (!problemId) {
      return res.status(400).json({ success: false, message: 'problemId is required' })
    }

    const now = new Date()
    const record = await prisma.dailyChallengeProgress.upsert({
      where: {
        studentProfileId_dateKey: {
          studentProfileId: profile.id,
          dateKey,
        },
      },
      update: {
        problemId,
        completed,
        completedAt: completed ? now : null,
      },
      create: {
        studentProfileId: profile.id,
        dateKey,
        problemId,
        completed,
        completedAt: completed ? now : null,
      },
    })

    if (completed) {
      await prisma.practiceProblemProgress.upsert({
        where: {
          studentProfileId_problemId: {
            studentProfileId: profile.id,
            problemId,
          },
        },
        update: {
          status: 'SOLVED',
          solvedAt: now,
          lastAttemptedAt: now,
        },
        create: {
          studentProfileId: profile.id,
          problemId,
          status: 'SOLVED',
          solvedAt: now,
          lastAttemptedAt: now,
        },
      })

      await prisma.practiceActivityLog.create({
        data: {
          studentProfileId: profile.id,
          dateKey,
          category: 'DSA',
          action: 'DAILY_CHALLENGE',
          minutes: Math.max(0, parseInt(req.body?.minutes, 10) || 15),
          problemId,
        },
      })
    }

    res.json({ success: true, data: record })
  } catch (error) {
    console.error('completeDailyChallenge error:', error)
    res.status(500).json({ success: false, message: 'Failed to update daily challenge' })
  }
}

// @desc    Upsert bookmark / completion / revision for CS, Language, or Company items
// @route   PUT /api/practice/bookmarks
// @access  Private (Student)
export const upsertTopicBookmark = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const { itemType, itemKey, isBookmarked, needsRevision, completed, note, category, minutes } = req.body
    if (!VALID_ITEM_TYPES.includes(itemType) || !itemKey) {
      return res.status(400).json({ success: false, message: 'Valid itemType and itemKey are required' })
    }

    const existing = await prisma.practiceTopicBookmark.findUnique({
      where: {
        studentProfileId_itemType_itemKey: {
          studentProfileId: profile.id,
          itemType,
          itemKey,
        },
      },
    })

    const saved = await prisma.practiceTopicBookmark.upsert({
      where: {
        studentProfileId_itemType_itemKey: {
          studentProfileId: profile.id,
          itemType,
          itemKey,
        },
      },
      update: {
        ...(isBookmarked !== undefined ? { isBookmarked: Boolean(isBookmarked) } : {}),
        ...(needsRevision !== undefined ? { needsRevision: Boolean(needsRevision) } : {}),
        ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
        ...(note !== undefined ? { note: String(note) } : {}),
      },
      create: {
        studentProfileId: profile.id,
        itemType,
        itemKey,
        isBookmarked: Boolean(isBookmarked),
        needsRevision: Boolean(needsRevision),
        completed: Boolean(completed),
        note: note !== undefined ? String(note) : null,
      },
    })

    if (completed === true && !existing?.completed) {
      await prisma.practiceActivityLog.create({
        data: {
          studentProfileId: profile.id,
          dateKey: toDateKey(),
          category: VALID_CATEGORIES.includes(category) ? category : itemType === 'LANG_QUESTION' ? 'LANGUAGE' : 'OS',
          action: 'SOLVED',
          minutes: Math.max(0, parseInt(minutes, 10) || 5),
          problemId: itemKey,
        },
      })
    }

    res.json({ success: true, data: saved })
  } catch (error) {
    console.error('upsertTopicBookmark error:', error)
    res.status(500).json({ success: false, message: 'Failed to save bookmark' })
  }
}

// @desc    Log practice activity (e.g., quiz completion or study session minutes)
// @route   POST /api/practice/activity
// @access  Private (Student)
export const logPracticeActivity = async (req, res) => {
  try {
    const profile = await getProfileOr404(req.user.id, res)
    if (!profile) return

    const category = VALID_CATEGORIES.includes(req.body?.category) ? req.body.category : 'DSA'
    const action = VALID_ACTIONS.includes(req.body?.action) ? req.body.action : 'ATTEMPTED'
    const minutes = Math.max(0, parseInt(req.body?.minutes, 10) || 0)

    const log = await prisma.practiceActivityLog.create({
      data: {
        studentProfileId: profile.id,
        dateKey: req.body?.dateKey || toDateKey(),
        category,
        action,
        minutes,
        problemId: req.body?.problemId || null,
      },
    })

    res.status(201).json({ success: true, data: log })
  } catch (error) {
    console.error('logPracticeActivity error:', error)
    res.status(500).json({ success: false, message: 'Failed to log practice activity' })
  }
}
