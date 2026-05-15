'use client'

import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Brain } from 'lucide-react'
import { useLogs } from '@/contexts/LogContext'
import { aiAPI } from '@/lib/api'

interface ChatMessage {
  role: 'user' | 'ai'
  message: string
}

export default function AIInsights() {
  const { logs } = useLogs() as any
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [isSending, setIsSending] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [chatHistory])

  // Compute simple insights from saved logs
  const now = new Date()
  const toDate = (s: any) => new Date(s)
  const normalized = Array.isArray(logs)
    ? logs
        .map((l: any) => ({ ...l, _date: toDate(l?.date || l?.createdAt || now) }))
        .filter((l: any) => !isNaN(l._date.getTime()))
    : []

  const isSameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const startOfWeek = (d: Date) => {
    const x = new Date(d)
    x.setHours(0, 0, 0, 0)
    const diff = (x.getDay() + 6) % 7
    x.setDate(x.getDate() - diff)
    return x
  }
  const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)

  const pick = (period: 'today' | 'week' | 'month') => {
    if (period === 'today') return normalized.filter((l: any) => isSameDay(l._date, now))
    if (period === 'week') {
      const s = startOfWeek(now)
      return normalized.filter((l: any) => l._date >= s && l._date <= now)
    }
    const s = startOfMonth(now)
    return normalized.filter((l: any) => l._date >= s && l._date <= now)
  }

  const calc = (items: any[]) => {
    const n = items.length || 0
    if (!n) return { mood: 0, sleep: 0, steps: 0, calories: 0 }
    const t = items.reduce(
      (acc: any, l: any) => ({
        mood: acc.mood + Number(l?.mood?.score ?? 0),
        sleep: acc.sleep + Number(l?.sleep?.duration ?? 0),
        steps: acc.steps + Number(l?.activity?.steps ?? 0),
        calories: acc.calories + Number(l?.food?.totalCalories ?? 0)
      }),
      { mood: 0, sleep: 0, steps: 0, calories: 0 }
    )
    return {
      mood: t.mood / n,
      sleep: t.sleep / n,
      steps: Math.round(t.steps / n),
      calories: Math.round(t.calories / n)
    }
  }

  const today = calc(pick('today'))
  const week = calc(pick('week'))
  const month = calc(pick('month'))

  const handleSend = async () => {
    const trimmed = chatInput.trim()
    if (!trimmed) return
    setIsSending(true)

    setChatHistory(prev => [...prev, { role: 'user', message: trimmed }])
    setChatInput('')

    // Try backend AI chat first
    try {
      const context = {
        today: { mood: today.mood, sleep: today.sleep, steps: today.steps, calories: today.calories },
        week: { mood: week.mood, sleep: week.sleep, steps: week.steps, calories: week.calories },
        month: { mood: month.mood, sleep: month.sleep, steps: month.steps, calories: month.calories }
      }
      const apiResp = await aiAPI.chat(trimmed, context)
      setChatHistory(prev => [...prev, { role: 'ai', message: apiResp.text }])
      setIsSending(false)
      return
    } catch (e) {
      // Fall back to local guidance if API is unavailable
    }

    const lower = trimmed.toLowerCase()

    // Determine period from question
    const period: 'today' | 'week' | 'month' = lower.includes('today')
      ? 'today'
      : lower.includes('month')
        ? 'month'
        : 'week'

    const metrics = period === 'today' ? today : period === 'week' ? week : month

    // Simple domain parsing
    const wantsMood = /(mood|stress|feel|anxious|depress|mental)/.test(lower)
    const wantsSleep = /(sleep|insomnia|rest)/.test(lower)
    const wantsActivity = /(activity|steps|exercise|workout|walk|run)/.test(lower)
    const wantsNutrition = /(calorie|nutrition|diet|food|meal|eat)/.test(lower)
    const wantsSummary = !(wantsMood || wantsSleep || wantsActivity || wantsNutrition)

    const advice: string[] = []

    if (wantsMood || wantsSummary) {
      const mood = Number(metrics.mood || 0)
      advice.push(`Mood (${period}): ${mood.toFixed(1)}/10.`)
      if (mood >= 7) advice.push('Your mood looks strong. Keep reinforcing what works: sunlight, short social check-ins, and consistent routines.')
      else if (mood >= 5) advice.push('Mood is stable. Try a 10–15 minute walk and 5 minutes of deep breathing today to nudge it upward.')
      else advice.push('Mood is low. Prioritize sleep hygiene tonight, a brief outdoor walk, and write one gratitude note. If low mood persists, consider professional support.')
    }

    if (wantsSleep || wantsSummary) {
      const sleepH = Number(metrics.sleep || 0)
      advice.push(`Sleep (${period}): ${sleepH.toFixed(1)}h on average.`)
      if (sleepH >= 7.5) advice.push('Sleep duration is healthy. Maintain consistent bed/wake times and a dark, cool room.')
      else if (sleepH >= 6) advice.push('Sleep is moderate. Aim for a fixed bedtime and limit screens 60 minutes before bed.')
      else advice.push('Sleep is short. Try an earlier wind‑down, avoid caffeine after noon, and keep naps under 20 minutes.')
    }

    if (wantsActivity || wantsSummary) {
      const stepsVal = Number(metrics.steps || 0)
      advice.push(`Activity (${period}): ~${stepsVal.toLocaleString()} steps/day.`)
      if (stepsVal >= 8000) advice.push('Great activity level. Add 1–2 short mobility blocks to prevent stiffness.')
      else if (stepsVal >= 4000) advice.push('Moderate activity. Add one 10–15 minute walk to reach the 8k zone.')
      else advice.push('Low activity. Start with a 5–10 minute walk after meals, aiming for 3 walks today.')
    }

    if (wantsNutrition || wantsSummary) {
      const cals = Number(metrics.calories || 0)
      advice.push(`Calories (${period}): ~${cals} kcal/day.`)
      if (cals >= 2200) advice.push('Calories trend high. Balance plates: 1/2 vegetables, 1/4 protein, 1/4 carbs. Add water before meals.')
      else if (cals >= 1400) advice.push('Calories look reasonable. Keep protein at each meal and include fiber (veggies/fruit).')
      else advice.push('Calories are low. Ensure regular meals/snacks with protein to support energy and mood.')
    }

    const header = `Here’s a ${period} insight based on your saved logs:`
    const disclaimer = 'Note: This assistant is for general wellness guidance and not a medical diagnosis.'

    const reply = [header, '', ...advice, '', disclaimer].join('\n')

    setChatHistory(prev => [...prev, { role: 'ai', message: reply }])
    setIsSending(false)
  }

  return (
    <div className="space-y-6">
      {/* AI Insights from Logs - styled cards */}
      <div className="space-y-4">
        {/* Section header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary-100">
              <Brain className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">AI Insights</h3>
              <p className="text-sm text-gray-600">Personalized recommendations based on your data</p>
            </div>
          </div>
        </div>

        {(() => {
          // Helper: last 7 vs previous 7 days
          const dayMs = 24 * 60 * 60 * 1000
          const start = new Date(now.getTime() - 13 * dayMs) // 14 days window
          const last14 = normalized.filter((l: any) => l._date >= start && l._date <= now)

          const recent7 = last14.filter((l: any) => l._date >= new Date(now.getTime() - 6 * dayMs))
          const prev7 = last14.filter((l: any) => l._date < new Date(now.getTime() - 6 * dayMs))

          const avgOf = (items: any[], pick: (l: any) => number) => {
            if (!items.length) return 0
            const sum = items.reduce((s, l) => s + pick(l), 0)
            return sum / items.length
          }

          const moodCurr = avgOf(recent7, l => Number(l?.mood?.score ?? 0))
          const moodPrev = avgOf(prev7, l => Number(l?.mood?.score ?? 0))
          const moodChange = moodPrev === 0 ? (moodCurr > 0 ? 100 : 0) : ((moodCurr - moodPrev) / Math.max(1, moodPrev)) * 100

          const sleepCurr = avgOf(recent7, l => Number(l?.sleep?.duration ?? 0))
          const sleepPrev = avgOf(prev7, l => Number(l?.sleep?.duration ?? 0))
          const sleepChange = sleepPrev === 0 ? (sleepCurr > 0 ? 100 : 0) : ((sleepCurr - sleepPrev) / Math.max(0.1, sleepPrev)) * 100

          const avgCaloriesWeek = Math.round(avgOf(recent7, l => Number(l?.food?.totalCalories ?? 0)))
          const targetCalories = 1800 // generic target band center

          const activeDays = new Set(
            recent7.filter((l: any) => Number(l?.activity?.steps ?? 0) >= 5000).map((l: any) => l._date.toISOString().slice(0, 10))
          ).size

          const impactBadge = (pct: number) => {
            const abs = Math.abs(pct)
            const label = abs >= 10 ? 'high impact' : abs >= 5 ? 'medium impact' : 'low impact'
            const cls = abs >= 10 ? 'bg-red-100 text-red-700' : abs >= 5 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
            return <span className={`px-2 py-0.5 rounded-full text-xs ${cls}`}>{label}</span>
          }

          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Mood Trend */}
              <div className={`rounded-lg p-5 border ${moodChange >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-lg">{moodChange >= 0 ? 'Mood Improvement Trend' : 'Mood Decline Trend'}</p>
                  {impactBadge(moodChange)}
                </div>
                <p className="mt-2 text-sm text-gray-700">
                  {moodChange >= 0
                    ? 'Your mood has been consistently improving over the past week. Great job!'
                    : 'Mood is trending down this week. Consider small boosts like a short walk or earlier sleep.'}
                </p>
                <p className="mt-3 text-sm text-gray-700">
                  Trend: <span className="font-semibold">{(moodChange || 0).toFixed(0)}%</span>
                  <span className="ml-4">Period: <span className="font-semibold">7 days</span></span>
                </p>
              </div>

              {/* Calories Optimization */}
              <div className="rounded-lg p-5 border bg-blue-50 border-blue-200">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-lg">Calorie Intake Optimization</p>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700">medium impact</span>
                </div>
                <p className="mt-2 text-sm text-gray-700">
                  Balance your meals to support stable energy. Aim for a daily average near the target range.
                </p>
                <p className="mt-3 text-sm text-gray-700">
                  Current: <span className="font-semibold">{avgCaloriesWeek || 0}</span>
                  <span className="ml-4">Recommended: <span className="font-semibold">{targetCalories - 200}-{targetCalories + 200}</span></span>
                </p>
              </div>

              {/* Sleep Quality */}
              <div className={`rounded-lg p-5 border ${sleepChange >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-lg">{sleepChange >= 0 ? 'Sleep Quality Improvement' : 'Sleep Quality Decline'}</p>
                  {impactBadge(sleepChange)}
                </div>
                <p className="mt-2 text-sm text-gray-700">
                  {sleepChange >= 0
                    ? 'Sleep duration improved this week.'
                    : 'Your sleep duration decreased this week. Consider reviewing your bedtime routine.'}
                </p>
                <p className="mt-3 text-sm text-gray-700">
                  {sleepChange >= 0 ? 'Increase' : 'Decline'}: <span className="font-semibold">{(sleepChange || 0).toFixed(0)}%</span>
                  <span className="ml-4">Period: <span className="font-semibold">7 days</span></span>
                </p>
              </div>

              {/* Exercise Consistency */}
              <div className="rounded-lg p-5 border bg-blue-50 border-blue-200">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-lg">Exercise Consistency</p>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700">medium impact</span>
                </div>
                <p className="mt-2 text-sm text-gray-700">
                  You're doing {activeDays >= 5 ? 'great' : 'well'} with activity! Try to maintain {activeDays >= 5 ? 'this' : 'or increase to a'} consistent routine.
                </p>
                <p className="mt-3 text-sm text-gray-700">
                  Frequency: <span className="font-semibold">{activeDays} days/week</span>
                  <span className="ml-4">Target: <span className="font-semibold">5–7 days/week</span></span>
                </p>
              </div>
            </div>
          )
        })()}
      </div>

      {/* Ask AI Assistant - Only section kept; Data Correlations removed */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary-100">
              <Brain className="h-5 w-5 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Ask AI Assistant</h3>
          </div>
          <MessageSquare className="h-5 w-5 text-gray-400" />
        </div>

        <div
          ref={listRef}
          className="border border-gray-200 rounded-lg p-4 h-60 overflow-y-auto bg-gray-50"
        >
          {chatHistory.length === 0 ? (
            <p className="text-sm text-gray-500">
              Ask about your health patterns, e.g., “How did sleep affect my mood last week?”
            </p>
          ) : (
            <div className="space-y-3">
              {chatHistory.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`px-3 py-2 rounded-lg text-sm max-w-[75%] ${
                      m.role === 'user' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200'
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center space-x-2">
          <input
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Type your question..."
            className="flex-1 input"
          />
          <button onClick={handleSend} disabled={isSending} className="btn btn-primary flex items-center space-x-2">
            <Send className="h-4 w-4" />
            <span>{isSending ? 'Sending...' : 'Send'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
