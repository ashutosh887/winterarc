import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { challenges, quotes as QUOTES } from '@/config'
import {
  ALL_WEEKDAYS, addDays, daysBetween, isValidYMD, nextAfter, parseYMD, planOf, recommendedChoice, seasonOn, seasonOpens,
  todayYMD, warmUpBefore, weekdayOf, winterOf, yearNum, type PlanChoice,
} from '@/lib/date'
import { PATHS, viewForPath } from '@/lib/routes'
import {
  DEFAULT_REMINDERS, REMINDER_SLOTS, anyReminderOn, firedId, isDue, missedSlots, normalizeReminders,
  nowMinutes, pruneFired, reminderText,
} from '@/lib/reminders'
import { KEYS, clearArcStorage, readStore, writeStore } from '@/lib/storage'
import { noteVisit, trackOnce } from '@/lib/visits'
import { LOG_CODEC } from '@/lib/log'
import { buildBackup, buildCSV, download, parseBackup, restoreBackup } from '@/lib/backup'
import { applyMeta } from '@/lib/meta'
import { isHabit } from '@/lib/habits'
import { SITE } from '@/lib/site'
import { track } from '@/clarity'
import { useLocalStorage } from './useLocalStorage'
import type { ShareData, ShareVia } from '@/lib/share'
import type {
  Achievement, ArcMode, ArcRange, ArcRecord, BeforeInstallPromptEvent, DayMark, Entries, Habit, HabitId, ISODate,
  MonthGroup, NextArc, Plan, ReminderSlot, Reminders, Settings, Stats, View,
} from '@/lib/types'

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}

function notificationsSupported(): boolean {
  try { return typeof window !== 'undefined' && 'Notification' in window } catch { return false }
}

async function raiseNotification(title: string, body: string, tag: string): Promise<boolean> {
  const opts: NotificationOptions = { body, tag, icon: '/pwa-192x192.png', badge: '/pwa-192x192.png', requireInteraction: false, silent: false }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (reg?.showNotification) {
        if (Notification.permission !== 'granted') return false
        await reg.showNotification(title, opts)
        return true
      }
    } catch { /* no worker, or the worker refused: fall through */ }
    try {
      if (Notification.permission !== 'granted') return false
      void new Notification(title, opts)
      return true
    } catch { /* retry once */ }
    if (attempt === 0) await new Promise(r => setTimeout(r, 800))
  }
  return false
}

function installHintDismissed() {
  try { return sessionStorage.getItem('wa_install_hint') === 'dismissed' } catch { return false }
}

const isRecord = (v: unknown) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** What the setup dialog hands back when somebody saves. */
export interface SetupDraft {
  name: string
  range: ArcRange
  plan: Plan
  mode: ArcMode
  next?: NextArc
  days: number[]
  reminders: Reminders
  habits: Habit[]
}

/** How setup was opened. A template pre-ticks its habits and opens on the habits step. */
export interface SetupSeed {
  template?: string
}

export function useArc() {
  const [settings, setSettings] = useLocalStorage<Settings | null>(KEYS.settings, null, v => v === null || isRecord(v))
  const [storedHabits, setHabits] = useLocalStorage<Habit[]>(KEYS.habits, [], Array.isArray)
  const [entries, setEntries, entriesBroken] = useLocalStorage<Entries>(KEYS.log, {}, isRecord, LOG_CODEC)
  const [history, setHistory] = useLocalStorage<ArcRecord[]>(KEYS.history, [], Array.isArray)
  const [view, setView] = useState<View>(() => viewForPath(window.location.pathname) ?? 'landing')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [today, setToday] = useState<ISODate>(todayYMD())
  const [selectedDate, setSelectedDate] = useState<ISODate>(todayYMD())
  const [setup, setSetup] = useState<SetupSeed | null>(null)
  const [stars, setStars] = useState<number | null>(null)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(() => window.waInstallPrompt ?? null)
  const [installed, setInstalled] = useState(isStandalone)
  const [installOutcome, setInstallOutcome] = useState<'accepted' | 'dismissed' | null>(null)
  const [showInstallHint, setShowInstallHint] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [justUpdated, setJustUpdated] = useState(() => {
    try {
      if (sessionStorage.getItem('wa_updated') !== '1') return false
      sessionStorage.removeItem('wa_updated')
      return true
    } catch { return false }
  })
  const remindersSupported = notificationsSupported()
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    () => (notificationsSupported() ? Notification.permission : 'denied'),
  )
  const [reminderTest, setReminderTest] = useState<'sent' | 'failed' | null>(null)
  const [clockMin, setClockMin] = useState(() => nowMinutes())
  const [firedLog, setFiredLog] = useState<string[]>(() => pruneFired(readStore<string[]>(KEYS.fired, []), todayYMD()))
  /** True for somebody who logs workouts but has no arc, so the app chrome treats them as a user too. */
  const [usesWorkout] = useState(() => {
    const logged = readStore<{ log?: unknown[] } | null>(KEYS.workout, null)?.log?.length ?? 0
    const bodyweight = Object.values(readStore<Record<string, unknown[]> | null>(KEYS.bodyweight, null) ?? {}).some(d => Array.isArray(d) && d.length > 0)
    return logged > 0 || bodyweight || readStore<unknown>(KEYS.workoutPlanId, null) !== null
  })

  useEffect(() => {
    if (installed) return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
      if (!installHintDismissed()) setShowInstallHint(true)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
      setInstallOutcome('accepted')
      setShowInstallHint(false)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    if (window.waInstallPrompt) setInstallEvent(window.waInstallPrompt)
    const t = installHintDismissed() ? 0 : window.setTimeout(() => setShowInstallHint(true), 2500)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      clearTimeout(t)
    }
  }, [installed])

  // An iPhone reports no install, so the first open from the home screen counts as one.
  useEffect(() => { if (installed) trackOnce('app_installed') }, [installed])

  useEffect(() => {
    if (!justUpdated) return
    const t = setTimeout(() => setJustUpdated(false), 7000)
    return () => clearTimeout(t)
  }, [justUpdated])

  useEffect(() => {
    const DAY = 86400000
    const cached = readStore<{ n: number; at: number } | null>(KEYS.stars, null)
    if (cached && typeof cached.n === 'number' && Date.now() - cached.at < DAY) setStars(cached.n)
  }, [])

  const starsAsked = useRef(false)
  function loadStars() {
    if (starsAsked.current || stars !== null) return
    starsAsked.current = true
    fetch(SITE.repo.replace('https://github.com/', 'https://api.github.com/repos/'), { signal: AbortSignal.timeout(5000) })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (typeof d?.stargazers_count !== 'number') return
        setStars(d.stargazers_count)
        writeStore(KEYS.stars, { n: d.stargazers_count, at: Date.now() })
      })
      .catch(() => {})
  }

  const effectiveHabits = useMemo(() => (Array.isArray(storedHabits) ? storedHabits.filter(isHabit) : []), [storedHabits])
  const hasData = !!settings && effectiveHabits.length > 0
  const recommended = useMemo(() => recommendedChoice(today), [today])
  const season = useMemo(() => seasonOn(today), [today])
  const winterArc = useMemo(() => winterOf(yearNum(today)), [today])
  const winterOpens = useMemo(() => seasonOpens(today), [today])
  const start = settings?.start ?? recommended.range.start
  const end = settings?.end ?? recommended.range.end
  const plan: Plan = settings ? planOf(settings) : 'year'
  const totalDays = useMemo(() => daysBetween(start, end), [start, end])
  const activeDaysKey = Array.isArray(settings?.activeDays) && settings.activeDays.length
    ? [...settings.activeDays].sort().join(',')
    : ALL_WEEKDAYS.join(',')
  const activeDays = useMemo(() => activeDaysKey.split(',').map(Number), [activeDaysKey])
  const isActiveDay = useCallback((d: ISODate) => activeDays.includes(weekdayOf(d)), [activeDays])
  const allDates = useMemo(() => Array.from({ length: totalDays }, (_, i) => addDays(start, i)), [start, totalDays])

  /** The habits owed on a day. A habit added part way through a run is not owed before its `since`. */
  const staggered = useMemo(() => effectiveHabits.some(h => h.since), [effectiveHabits])
  const dueOn = useCallback(
    (d: ISODate) => (staggered ? effectiveHabits.filter(h => !h.since || h.since <= d) : effectiveHabits),
    [effectiveHabits, staggered],
  )
  const tally = useCallback((d: ISODate): DayMark => {
    const due = dueOn(d)
    const e = entries[d]
    let done = 0
    if (e) for (const h of due) if (e[h.id]) done++
    return { done, due: due.length, rest: !isActiveDay(d) }
  }, [dueOn, entries, isActiveDay])
  const marks = useMemo(() => new Map(allDates.map(d => [d, tally(d)])), [allDates, tally])
  const mark = useCallback((d: ISODate): DayMark => marks.get(d) ?? tally(d), [marks, tally])
  const isPerfectDay = useCallback((d: ISODate) => {
    const m = mark(d)
    return m.due > 0 && m.done === m.due
  }, [mark])

  const [undo, setUndo] = useState<{ date: ISODate; entry: Record<HabitId, boolean> } | null>(null)
  const selectedIsFuture = selectedDate > today
  const arcStarted = today >= start
  const daysToStart = arcStarted ? 0 : daysBetween(today, start) - 1
  const arcEnded = today > end
  const arcMode: ArcMode = settings?.mode === 'warmup' ? 'warmup' : 'arc'
  const isWarmUp = arcMode === 'warmup'
  const warmUp = useMemo(() => (arcStarted ? null : warmUpBefore(start, today)), [arcStarted, start, today])
  const savedNext = settings?.next
  const resumeArc = useMemo<NextArc | null>(() => {
    if (!savedNext || !isValidYMD(savedNext.start) || !isValidYMD(savedNext.end)) return null
    if (savedNext.end < today) return null
    return { start: savedNext.start < today ? today : savedNext.start, end: savedNext.end, plan: planOf(savedNext) }
  }, [savedNext, today])
  /** What one tap rolls a finished run into: the arc a warm-up was leading to, or the plan that follows. */
  const follow = useMemo<PlanChoice>(() => {
    if (resumeArc) return { id: 'resume', plan: resumeArc.plan ?? 'partial', label: 'your arc', range: { start: resumeArc.start, end: resumeArc.end }, mode: 'arc' }
    return nextAfter({ plan: isWarmUp ? 'year' : plan, days: totalDays }, today)
  }, [resumeArc, isWarmUp, plan, totalDays, today])
  const nextArc = follow.range
  const canRollOver = arcEnded && !(nextArc.start === start && nextArc.end === end)
  const runNoun = isWarmUp ? 'Warm-up day' : 'Day'
  const runLabel = isWarmUp ? 'Warm-up' : 'Day'
  /** What this run is called: the year for a year plan, the season for a winter arc. */
  const runName = isWarmUp ? 'Warm-up' : plan === 'year' ? String(yearNum(end)) : plan === 'winter' ? 'Winter arc' : 'Your arc'

  const months = useMemo(() => {
    const fmt = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
    const byKey = new Map<string, { key: string; label: string; dates: ISODate[] }>()
    allDates.forEach(d => {
      const key = d.slice(0, 7)
      let group = byKey.get(key)
      if (!group) {
        group = { key, label: fmt.format(parseYMD(d)), dates: [] }
        byKey.set(key, group)
      }
      group.dates.push(d)
    })
    return [...byKey.values()].map((m): MonthGroup => ({
      ...m,
      scheduled: m.dates.filter(isActiveDay).length,
      perfect: m.dates.filter(d => isActiveDay(d) && isPerfectDay(d)).length,
    }))
  }, [allDates, isActiveDay, isPerfectDay])

  const focusMonth = useMemo(() => {
    const clamped = today < start ? start : today > end ? end : today
    return clamped.slice(0, 7)
  }, [today, start, end])

  const [openMonths, setOpenMonths] = useState<string[]>([])
  useEffect(() => { setOpenMonths([focusMonth]) }, [focusMonth])

  useEffect(() => {
    const tick = () => {
      setToday(prev => {
        const now = todayYMD()
        if (now === prev) return prev
        setSelectedDate(sel => (sel === prev ? now : sel))
        return now
      })
      setClockMin(nowMinutes())
      setFiredLog(prev => {
        const next = pruneFired(readStore<string[]>(KEYS.fired, []), todayYMD())
        return next.length === prev.length && next.every((k, i) => k === prev[i]) ? prev : next
      })
    }
    const id = setInterval(tick, 60000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick) }
  }, [])

  useEffect(() => {
    const onPop = () => setView(viewForPath(window.location.pathname) ?? 'landing')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const routedOnce = useRef(false)
  useEffect(() => {
    if (routedOnce.current) return
    routedOnce.current = true
    if (viewForPath(window.location.pathname) === null) window.history.replaceState({}, '', '/')
    const here = viewForPath(window.location.pathname) ?? 'landing'
    if (hasData && here === 'landing') {
      setView('tracker')
      window.history.replaceState({}, '', PATHS.tracker)
    }
    // Somebody who only tracks workouts has no arc, so the app opens on the workout page for them.
    if (!hasData && usesWorkout && (here === 'landing' || here === 'tracker')) {
      setView('workout')
      window.history.replaceState({}, '', PATHS.workout)
    }
  }, [hasData, usesWorkout])

  // A tab left open overnight has not come back, so a return only counts while somebody is looking.
  useEffect(() => {
    if (!hasData && !usesWorkout) return
    const note = () => { if (document.visibilityState === 'visible') noteVisit(todayYMD()) }
    note()
    document.addEventListener('visibilitychange', note)
    return () => document.removeEventListener('visibilitychange', note)
  }, [hasData, usesWorkout, today])

  useEffect(() => {
    if (!hasData && (view === 'tracker' || view === 'dashboard')) return
    const path = PATHS[view] ?? '/'
    if (window.location.pathname !== path) window.history.replaceState({}, '', path)
  }, [view, hasData])
  useEffect(() => { applyMeta(view) }, [view])
  /** The accent turns from gold to ice while the winter arc is live. */
  useEffect(() => {
    if (season === 'live') document.documentElement.dataset.season = 'winter'
    else delete document.documentElement.dataset.season
  }, [season])
  useEffect(() => {
    if (selectedDate < start) setSelectedDate(start)
    else if (selectedDate > end) setSelectedDate(today < start ? start : today > end ? end : today)
  }, [start, end, selectedDate, today])

  /** The numbers for any stretch of days. The run uses it for the whole arc, and winter arc mode for October to December. */
  const tallyRange = useCallback((dates: ISODate[]): Stats => {
    const from = dates[0], to = dates[dates.length - 1]
    let perfect = 0, totalChecked = 0, totalPossible = 0, scheduled = 0, soFar = 0, owedSoFar = 0, best = 0, run = 0
    let lastLogged: ISODate | null = null
    for (const d of dates) {
      const m = mark(d)
      if (m.done > 0) lastLogged = d
      if (m.rest) continue
      scheduled++
      totalChecked += m.done
      totalPossible += m.due
      if (d <= today) { soFar++; owedSoFar += m.due }
      if (m.due > 0 && m.done === m.due) { perfect++; run++; best = Math.max(best, run) } else run = 0
    }
    let anchor: ISODate | null = from && today >= from ? (today > to ? to : today) : lastLogged
    if (anchor === today && !mark(today).rest && !isPerfectDay(today)) anchor = addDays(today, -1)
    let streak = 0
    if (anchor) {
      for (let i = dates.length - 1; i >= 0; i--) {
        const d = dates[i]
        if (d > anchor) continue
        if (mark(d).rest) continue
        if (isPerfectDay(d)) streak++; else break
      }
    }
    const total = dates.length
    const dayNum = !from || today < from ? 0 : today > to ? total : daysBetween(from, today)
    return {
      perfect, scheduled, totalChecked, totalPossible, soFar,
      pct: totalPossible ? Math.round((totalChecked / totalPossible) * 100) : 0,
      rate: owedSoFar ? Math.round((totalChecked / owedSoFar) * 100) : 0,
      perfectPct: soFar ? Math.round((perfect / soFar) * 100) : 0,
      streak, bestStreak: best, dayNum, remaining: Math.max(0, total - dayNum),
    }
  }, [mark, isPerfectDay, today])

  const stats = useMemo(() => tallyRange(allDates), [tallyRange, allDates])

  /**
   * Winter arc mode inside a longer run. While October to December is live and
   * the run covers it, the same log is also read as a winter arc, so a year plan
   * gets the season without restarting anything.
   */
  const winter = useMemo(() => {
    if (!hasData || isWarmUp || plan === 'winter' || season !== 'live') return null
    const from = start > winterArc.start ? start : winterArc.start
    const to = end < winterArc.end ? end : winterArc.end
    if (from > to) return null
    return { from, to, stats: tallyRange(allDates.filter(d => d >= from && d <= to)), total: daysBetween(from, to) }
  }, [hasData, isWarmUp, plan, season, start, end, winterArc, tallyRange, allDates])
  /** The season is on for this person: a winter arc of their own, or one inside their year. */
  const winterMode = season === 'live' && hasData && (plan === 'winter' || winter !== null)

  const selectedHabits = useMemo(() => dueOn(selectedDate), [dueOn, selectedDate])
  const dayDoneCount = mark(selectedDate).done
  const dayComplete = selectedHabits.length > 0 && dayDoneCount === selectedHabits.length
  const dailyPct = selectedHabits.length ? Math.round((dayDoneCount / selectedHabits.length) * 100) : 0
  const dayPct = totalDays ? Math.round((stats.dayNum / totalDays) * 100) : 0

  const runHeadline = `${runNoun} ${stats.dayNum} of ${totalDays}`
  const runShort = `${runNoun} ${stats.dayNum}/${totalDays}`

  const storedReminders = settings?.reminders
  const reminders = useMemo(() => normalizeReminders(storedReminders), [storedReminders])
  const remindersSet = anyReminderOn(reminders)
  const remindersOn = remindersSupported && notifPermission === 'granted' && remindersSet

  const remindersWereOn = useRef(remindersOn)
  useEffect(() => {
    if (remindersOn && !remindersWereOn.current) track('reminders_on')
    remindersWereOn.current = remindersOn
  }, [remindersOn])

  useEffect(() => {
    if (!remindersOn || !hasData) return
    let raising = false
    let cancelled = false
    const tick = async () => {
      if (raising || cancelled) return
      if (document.visibilityState === 'visible' && document.hasFocus()) return
      const day = todayYMD()
      if (day < start || day > end || !isActiveDay(day)) return
      if (isPerfectDay(day)) return
      const now = nowMinutes()
      const log = pruneFired(readStore<string[]>(KEYS.fired, []), day)
      const slot = REMINDER_SLOTS.find(sl => !log.includes(firedId(day, sl)) && isDue(reminders[sl], now))
      if (!slot) return
      raising = true
      try {
        const { title, body } = reminderText(runHeadline, dueOn(day), entries[day] || {})
        const shown = await raiseNotification(title, body, firedId(day, slot))
        if (!shown || cancelled) return
        const fresh = pruneFired(readStore<string[]>(KEYS.fired, []), day)
        const key = firedId(day, slot)
        const next = fresh.includes(key) ? fresh : [...fresh, key]
        if (!fresh.includes(key)) writeStore(KEYS.fired, next)
        setFiredLog(next)
      } finally {
        raising = false
      }
    }
    const id = setInterval(() => { void tick() }, 30000)
    void tick()
    const onVisibility = () => { void tick() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [remindersOn, hasData, reminders, start, end, isActiveDay, isPerfectDay, entries, dueOn, runHeadline])

  useEffect(() => {
    if (!remindersSupported || !navigator.permissions?.query) return
    let status: PermissionStatus | null = null
    const onChange = () => status && setNotifPermission(status.state === 'granted' ? 'granted' : status.state === 'denied' ? 'denied' : 'default')
    navigator.permissions.query({ name: 'notifications' as PermissionName })
      .then(s => { status = s; s.addEventListener('change', onChange) })
      .catch(() => {})
    return () => status?.removeEventListener('change', onChange)
  }, [remindersSupported])

  const missedReminders = useMemo(() => {
    if (!remindersOn || !hasData) return []
    if (today < start || today > end || !isActiveDay(today) || isPerfectDay(today)) return []
    return missedSlots(reminders, firedLog, today, clockMin)
  }, [remindersOn, hasData, today, start, end, isActiveDay, isPerfectDay, reminders, firedLog, clockMin])

  function writeReminders(next: Reminders) {
    setSettings(prev => (prev ? { ...prev, reminders: next } : prev))
  }
  function setReminderTime(slot: ReminderSlot, value: string | null) {
    writeReminders({ ...reminders, [slot]: value && value.length === 5 ? value : null })
  }
  async function askForReminders() {
    if (!remindersSupported) return
    let p = Notification.permission
    if (p === 'default') {
      try { p = await Notification.requestPermission() } catch { return }
    }
    setNotifPermission(p)
    if (p === 'granted' && !anyReminderOn(reminders)) writeReminders(DEFAULT_REMINDERS)
  }
  function turnOffReminders() { writeReminders({ morning: null, evening: null }) }
  async function testReminder() {
    const { title, body } = reminderText(runHeadline, dueOn(today), entries[today] || {})
    const ok = await raiseNotification(title, body, `wa-test-${Date.now()}`)
    setReminderTest(ok ? 'sent' : 'failed')
    setTimeout(() => setReminderTest(null), 4000)
  }

  const quote = useMemo(() => QUOTES[Number.isFinite(stats.dayNum) ? stats.dayNum % QUOTES.length : 0], [stats.dayNum])
  const quoteCredit = quote.source ? `${quote.author}, ${quote.source}` : quote.author

  const achievements = useMemo(() => challenges.map((c): Achievement => {
    const value = c.metric === 'checks' ? stats.totalChecked
      : c.metric === 'perfect' ? stats.perfect
      : c.metric === 'streak' ? stats.bestStreak
      : stats.pct
    const target = c.target || stats.scheduled || totalDays
    const isPct = c.metric === 'pct'
    return {
      ...c, value, target, isPct,
      unlock: value >= target,
      pct: Math.min(100, Math.round((value / target) * 100)),
      progress: isPct ? `${value}% of ${target}%` : `${value} of ${target}`,
    }
  }), [stats, totalDays])

  function toggleHabit(date: ISODate, habitId: HabitId) {
    if (date > today || date < start || date > end) return
    setUndo(null)
    setEntries(prev => {
      const cur = { ...(prev[date] || {}) }
      cur[habitId] = !cur[habitId]
      if (!cur[habitId]) delete cur[habitId]
      return { ...prev, [date]: cur }
    })
  }
  /** Marks every habit owed that day, or clears them when they are all done already. */
  function toggleDay(date: ISODate) {
    if (date > today) return
    const due = dueOn(date)
    if (!due.length) return
    const allDone = isPerfectDay(date)
    if (allDone) setUndo({ date, entry: { ...(entries[date] || {}) } })
    setEntries(prev => {
      const kept = { ...(prev[date] || {}) }
      due.forEach(h => { if (allDone) delete kept[h.id]; else kept[h.id] = true })
      return { ...prev, [date]: kept }
    })
  }
  function restoreUndo() {
    if (!undo) return
    setEntries(prev => ({ ...prev, [undo.date]: { ...undo.entry } }))
    setUndo(null)
  }

  /** Files the run that is being left, as a handful of numbers, when it has anything logged. */
  function archiveRun() {
    if (!hasData || stats.totalChecked === 0) return
    const record: ArcRecord = {
      start, end, plan, ...(isWarmUp ? { warmup: true } : {}),
      habits: effectiveHabits.length, perfect: stats.perfect, scheduled: stats.soFar, pct: stats.rate, best: stats.bestStreak,
    }
    setHistory(prev => [record, ...(Array.isArray(prev) ? prev : []).filter(r => !(r.start === start && r.end === end))].slice(0, 60))
  }
  function switchArc(range: ArcRange, mode: ArcMode, nextPlan: Plan, next?: NextArc) {
    archiveRun()
    setSettings({
      start: range.start,
      end: range.end,
      mode,
      plan: nextPlan,
      name: settings?.name ?? null,
      activeDays: Array.isArray(settings?.activeDays) && settings.activeDays.length ? settings.activeDays : ALL_WEEKDAYS,
      reminders,
      ...(next ? { next } : {}),
    })
    // A new run owes every habit from its first day.
    if (staggered) setHabits(effectiveHabits.map(({ since: _since, ...h }) => h))
    setSelectedDate(today < range.start ? range.start : today > range.end ? range.end : today)
    setUndo(null)
  }
  function startWarmUp() { if (warmUp) switchArc(warmUp, 'warmup', plan, { start, end, plan }) }
  function startNext() { switchArc(nextArc, 'arc', follow.plan) }
  function startToday() { switchArc({ start: today, end: plan === 'partial' ? addDays(today, Math.max(0, totalDays - 1)) : end }, 'arc', plan) }

  function startOnboarding(seed: SetupSeed = {}) {
    setSetup(seed)
    track('setup_opened')
  }
  /** Saves what setup collected. Returns a sentence to show when it cannot. */
  function saveSetup(draft: SetupDraft): string | null {
    const { range } = draft
    if (!draft.habits.length) return 'Pick at least one habit. Three to five works well.'
    if (!isValidYMD(range.start) || !isValidYMD(range.end)) return 'Pick a valid start and end date.'
    if (range.start > range.end) return 'The start date has to come before the end date.'
    if (daysBetween(range.start, range.end) > 731) return 'Keep it under two years. Pick a closer end date.'
    const sameRun = !!settings && settings.start === range.start
    if (hasData && !sameRun) archiveRun()
    const joining = sameRun && hasData && today > range.start
    const chosen = draft.habits.map(({ since: _since, ...h }): Habit => {
      const before = effectiveHabits.find(p => p.id === h.id)
      const since = before ? (sameRun ? before.since : undefined) : joining ? today : undefined
      return since ? { ...h, since } : h
    })
    setSettings({
      start: range.start, end: range.end, name: draft.name.trim() || null, plan: draft.plan, mode: draft.mode,
      activeDays: draft.days.length ? draft.days : ALL_WEEKDAYS, reminders: normalizeReminders(draft.reminders),
      ...(draft.next ? { next: draft.next } : {}),
    })
    if (anyReminderOn(draft.reminders)) void askForReminders()
    setHabits(chosen)
    setSetup(null)
    goTo('tracker')
    setSelectedDate(today < range.start ? range.start : today > range.end ? range.end : today)
    track('arc_saved')
    return null
  }

  const fileStem = `winnerarc-${start}_${end}`
  function exportJSON() {
    const data = buildBackup({ ...(settings as Settings), start, end, name: settings?.name ?? null, activeDays }, effectiveHabits, entries, history)
    download(`${fileStem}.json`, JSON.stringify(data, null, 2), 'application/json')
  }
  function exportCSV() {
    download(`${fileStem}.csv`, buildCSV(effectiveHabits, entries, allDates, mark), 'text/csv')
  }
  /** Replaces this browser's data with an exported file. Returns a sentence when the file is not usable. */
  async function importBackup(file: File): Promise<string | null> {
    let text: string
    try { text = await file.text() } catch { return 'That file could not be read.' }
    const backup = parseBackup(text)
    if (!backup) return `That is not a ${SITE.name} or ${SITE.formerName} export.`
    if (!restoreBackup(backup)) return 'This browser refused to save it. Private windows block storage.'
    window.location.replace(PATHS.tracker)
    return null
  }
  function resetAll(backupFirst: boolean) {
    const clear = () => {
      clearArcStorage()
      window.location.replace('/')
    }
    if (!backupFirst || !settings) return clear()
    exportJSON()
    setTimeout(clear, 1200)
  }
  /** Built when somebody opens the prompt panel, not on every check. */
  function buildPrompt(): string {
    return `Here is my habit data from ${start} to ${end}. Habits: ${effectiveHabits.map(h => h.name).join(', ')}. Days elapsed: ${stats.dayNum} of ${totalDays}. Perfect days: ${stats.perfect} of ${stats.soFar} scheduled so far (${stats.perfectPct}%). Checks completed so far: ${stats.rate}%. Current streak: ${stats.streak}, best ${stats.bestStreak}.\nRaw entries: ${JSON.stringify(entries).slice(0, 4000)}\n\nTell me which habit I miss most and on which weekdays. Then give me one change to make this week. Keep it under 150 words and skip the pep talk.`
  }

  /** The share card code is a separate chunk that loads the first time somebody shares. */
  function share(via: ShareVia, achievement?: Achievement) {
    const data: ShareData = {
      headline: plan === 'year' && !isWarmUp ? `${runName}, day ${stats.dayNum} of ${totalDays}` : runHeadline,
      short: runShort,
      fileStem: `${isWarmUp ? 'warmup-' : ''}day${stats.dayNum}`,
      habits: effectiveHabits.map(h => h.name),
      stats,
      dates: allDates,
      marks: allDates.map(mark),
      today,
      quote: { text: quote.text, credit: quoteCredit, share: `"${quote.text}"\n${quote.author}` },
      achievement,
    }
    void import('@/lib/share').then(m => m.shareVia(via, data))
  }

  /** Winter arc gets a menu entry while it can be started or is running. The page itself is always reachable. */
  const winterInNav = season !== 'closed' || plan === 'winter'
  const navLinks = useMemo(() => {
    const link = (label: string, to: View, group: 'app' | 'learn') => ({ label, view: to, group, active: view === to })
    return [
      ...(hasData ? [link('Today', 'tracker', 'app'), link('Stats', 'dashboard', 'app')] : []),
      link('Workout', 'workout', 'app'),
      link('Templates', 'templates', 'learn'),
      ...(winterInNav ? [link('Winter arc', 'about', 'learn')] : []),
      link('Resources', 'resources', 'learn'),
    ]
  }, [view, hasData, winterInNav])

  useEffect(() => {
    if (view !== 'tracker' || !hasData || setup || confirmReset || shareOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Ticking a habit with the mouse leaves its checkbox focused, and that is not typing.
      const el = document.activeElement as HTMLElement | null
      const box = el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')
      if ((el?.tagName === 'INPUT' && !box) || el?.tagName === 'TEXTAREA' || el?.isContentEditable) return
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepDay(-1); return }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepDay(1); return }
      if (e.key === 't' || e.key === 'T') { setSelectedDate(today < end ? today : end); return }
      const i = Number(e.key)
      if (Number.isInteger(i) && i >= 1 && i <= Math.min(9, selectedHabits.length)) {
        e.preventDefault()
        toggleHabit(selectedDate, selectedHabits[i - 1].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const dayFmt = useMemo(() => new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'short' }), [])
  const longFmt = useMemo(() => new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric' }), [])
  const longYearFmt = useMemo(() => new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' }), [])
  function longDate(d: ISODate) {
    return (d.slice(0, 4) === today.slice(0, 4) ? longFmt : longYearFmt).format(parseYMD(d))
  }
  const followDays = daysBetween(nextArc.start, nextArc.end)
  const nextArcCta = resumeArc
    ? (follow.plan === 'winter' ? 'Start the winter arc' : follow.plan === 'year' ? `Start ${yearNum(nextArc.end)}` : 'Start your arc')
    : follow.plan === 'year' ? `Start ${follow.label}` : `Start another ${followDays} days`
  const nextArcLabel = resumeArc
    ? `${follow.plan === 'winter' ? 'The winter arc' : follow.plan === 'year' ? `Your ${yearNum(nextArc.end)}` : 'Your arc'} runs ${longDate(nextArc.start)} to ${longDate(nextArc.end)}.`
    : follow.plan === 'year'
      ? `${follow.label} runs ${nextArc.start === today ? 'from today' : `from ${longDate(nextArc.start)}`} to ${longDate(nextArc.end)}.`
      : `Another ${followDays} days, from today to ${longDate(nextArc.end)}.`

  function dayLabel(d: ISODate) {
    if (d === today) return 'Today'
    if (d === addDays(today, -1)) return 'Yesterday'
    return dayFmt.format(parseYMD(d))
  }
  function stepDay(delta: number) {
    const cap = today < end ? today : end
    const next = addDays(selectedDate, delta)
    if (next < start || next > cap) return
    setSelectedDate(next)
    setUndo(null)
  }
  const habitStreak = useCallback((id: HabitId) => {
    let count = 0
    for (let i = allDates.length - 1; i >= 0; i--) {
      const d = allDates[i]
      if (d > today) continue
      if (!isActiveDay(d)) continue
      if ((entries[d] || {})[id]) count++
      else if (d < today) break
    }
    return count
  }, [allDates, entries, isActiveDay, today])

  /** Copies the home page address, or the address given. It is also a click handler, so anything but a string is ignored. */
  function copyLink(url?: unknown) {
    navigator.clipboard?.writeText(typeof url === 'string' ? url : SITE.url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }).catch(() => {})
  }
  function dismissInstallHint() {
    setShowInstallHint(false)
    try { sessionStorage.setItem('wa_install_hint', 'dismissed') } catch { /* private mode */ }
  }
  async function runInstall() {
    if (!installEvent) {
      if (view !== 'install') goTo('install')
      dismissInstallHint()
      return
    }
    setInstallOutcome(null)
    installEvent.prompt()
    let outcome: 'accepted' | 'dismissed' = 'dismissed'
    try { outcome = (await installEvent.userChoice).outcome } catch { /* prompt went away */ }
    setInstallEvent(null)
    window.waInstallPrompt = null
    setInstallOutcome(outcome)
    if (outcome === 'accepted') setInstalled(true)
    dismissInstallHint()
  }

  function goTo(next: View) {
    const path = PATHS[next] ?? '/'
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setView(next)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return {
    settings, setSettings, entries, setEntries, entriesBroken, history,
    view, goTo, mobileMenuOpen, setMobileMenuOpen, navLinks, usesWorkout,
    today, selectedDate, setSelectedDate, selectedIsFuture, selectedHabits, dayLabel, stepDay, longDate,
    setup, setSetup, startOnboarding, saveSetup,
    stars, loadStars,
    installEvent, installed, installOutcome, showInstallHint, dismissInstallHint, runInstall,
    copied, copyLink, shareOpen, setShareOpen, share, confirmReset, setConfirmReset, resetAll,
    justUpdated, setJustUpdated,
    effectiveHabits, hasData, start, end, plan, totalDays, activeDays, isActiveDay, allDates,
    mark, isPerfectDay, dueOn, months, focusMonth, openMonths, setOpenMonths,
    undo, restoreUndo, toggleHabit, toggleDay,
    arcStarted, daysToStart, arcEnded, isWarmUp, warmUp, runName, runNoun, runLabel, runHeadline, runShort,
    season, winterArc, winterOpens, winter, winterMode, recommended,
    nextArc, nextArcLabel, nextArcCta, canRollOver, startWarmUp, startNext, startToday,
    remindersSupported, notifPermission, reminders, remindersSet, remindersOn, missedReminders, reminderTest,
    setReminderTime, askForReminders, turnOffReminders, testReminder,
    stats, dayDoneCount, dayComplete, dailyPct, dayPct, habitStreak,
    quote, quoteCredit, achievements,
    exportJSON, exportCSV, importBackup, buildPrompt,
  }
}

export type Arc = ReturnType<typeof useArc>
