'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { RazorpayCheckoutModal } from '@/components/commerce/razorpay-checkout-modal'
import {
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Check,
  Award,
  Sparkles,
  Lightbulb,
  X,
  CreditCard,
  ArrowRight,
  Send,
  FileText,
  Smartphone,
  ShieldCheck,
  Zap,
  TrendingUp,
  Flame,
  Star,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { evaluateAssessmentAttempt } from '@/packages/core/src/scoring/evaluator'
import { SEED_CONFIDENTIAL_SOLUTIONS } from '@/packages/core/src/data/seed-catalog'
import { shuffleAndBalanceOptions } from '@/lib/assessment/class-diagnostic-engine'
import type {
  AuthorizedQuestion,
  AssessmentBlueprint,
  AssessmentResult,
  SubmittedAnswer,
  ConfidentialQuestionSolution,
} from '@/packages/core/src/types'

// ============================================================================
// CLIENT-SIDE SYNTHESIZED WEB AUDIO ENGINE (ZERO EXTERNAL ASSETS / ZERO LATENCY)
// ============================================================================
class WebAudioFX {
  private ctx: AudioContext | null = null

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (AudioCtx) {
          this.ctx = new AudioCtx()
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {})
      }
      return this.ctx
    } catch {
      return null
    }
  }

  playCorrect(streak: number = 1) {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const now = ctx.currentTime

      const baseFreq = streak >= 3 ? 587.33 : 523.25 // D5 or C5
      const highFreq = streak >= 3 ? 783.99 : 659.25 // G5 or E5

      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const gain = ctx.createGain()

      osc1.type = 'sine'
      osc2.type = 'sine'

      osc1.frequency.setValueAtTime(baseFreq, now)
      osc2.frequency.setValueAtTime(highFreq, now + 0.08)

      gain.gain.setValueAtTime(0.15, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)

      osc1.connect(gain)
      osc2.connect(gain)
      gain.connect(ctx.destination)

      osc1.start(now)
      osc1.stop(now + 0.12)
      osc2.start(now + 0.08)
      osc2.stop(now + 0.35)
    } catch {}
  }

  playWrong() {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const now = ctx.currentTime

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22)

      gain.gain.setValueAtTime(0.12, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.22)
    } catch {}
  }

  playFanfare() {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const now = ctx.currentTime
      const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + idx * 0.09)
        gain.gain.setValueAtTime(0.15, now + idx * 0.09)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + idx * 0.09)
        osc.stop(now + idx * 0.09 + 0.25)
      })
    } catch {}
  }
}

const audioFX = new WebAudioFX()

interface TestRunnerModalProps {
  blueprint: AssessmentBlueprint | null
  questions: AuthorizedQuestion[]
  solutions?: ConfidentialQuestionSolution[]
  isOpen: boolean
  onClose: () => void
  onUnlockPaidPack?: (productId: string) => void
}

export function TestRunnerModal({
  blueprint,
  questions,
  solutions,
  isOpen,
  onClose,
  onUnlockPaidPack,
}: TestRunnerModalProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0)
  const [userSelectedAnswers, setUserSelectedAnswers] = useState<Record<string, string>>({})
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(600)
  const [activeTab, setActiveTab] = useState<'explanation' | 'hint' | 'related'>('explanation')
  const [assessmentResult, setAssessmentResult] = useState<AssessmentResult | null>(null)
  const [isResultsUnlocked, setIsResultsUnlocked] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tx_unlocked_pack') === 'true'
    }
    return false
  })
  const [inlineCheckoutProductId, setInlineCheckoutProductId] = useState<string | null>(null)

  // Mobile drawer toggle for step-by-step guidance
  const [isMobileGuidanceOpen, setIsMobileGuidanceOpen] = useState(false)

  // Gaming Engine State
  const [streak, setStreak] = useState<number>(0)
  const [maxStreak, setMaxStreak] = useState<number>(0)
  const [totalXp, setTotalXp] = useState<number>(0)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [attemptRound, setAttemptRound] = useState<number>(1)
  const [floatingFeedback, setFloatingFeedback] = useState<{
    text: string
    isCorrect: boolean
    id: number
  } | null>(null)

  // Local active questions guaranteed to have options shuffled and balanced across A, B, C, D
  const [activeQuestionsList, setActiveQuestionsList] = useState<AuthorizedQuestion[]>([])

  // Parent Lead Form state
  const [leadStudentName, setLeadStudentName] = useState('')
  const [leadParentPhone, setLeadParentPhone] = useState('')
  const [leadParentEmail, setLeadParentEmail] = useState('')
  const [isSubmittingLead, setIsSubmittingLead] = useState(false)
  const [leadSubmitted, setLeadSubmitted] = useState(false)

  // Memoized solutions map combining seed solutions and any dynamically passed solutions
  const solutionsMap = useMemo(() => {
    const map = new Map<string, ConfidentialQuestionSolution>(SEED_CONFIDENTIAL_SOLUTIONS)
    if (solutions && solutions.length > 0) {
      for (const s of solutions) {
        map.set(s.questionId, s)
      }
    }
    return map
  }, [solutions])

  // Reset state when blueprint changes or modal opens
  useEffect(() => {
    if (isOpen && blueprint) {
      setCurrentQuestionIndex(0)
      setUserSelectedAnswers({})
      setAssessmentResult(null)
      setTimeRemainingSeconds(blueprint.durationMinutes * 60)
      setLeadSubmitted(false)
      setIsMobileGuidanceOpen(false)
      setStreak(0)
      setMaxStreak(0)
      setTotalXp(0)
      setFloatingFeedback(null)

      // Guarantee balanced options across A, B, C, D (eliminating Option A bias completely)
      if (questions && questions.length > 0) {
        const { questions: balanced } = shuffleAndBalanceOptions(questions, solutions || [])
        setActiveQuestionsList(balanced)
      } else {
        setActiveQuestionsList([])
      }
    }
  }, [isOpen, blueprint, questions, solutions])

  // Timer countdown
  useEffect(() => {
    if (!isOpen || !blueprint || assessmentResult) return

    const timer = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isOpen, blueprint, assessmentResult])

  const activeList = activeQuestionsList.length > 0 ? activeQuestionsList : questions

  if (!isOpen || !blueprint || activeList.length === 0) return null

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleSelectOption = (questionId: string, optionId: string) => {
    // Only register initial choice per question so learners cannot exploit streak points
    if (userSelectedAnswers[questionId]) return

    setUserSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }))

    const sol = solutionsMap.get(questionId)
    const isCorrect = sol ? sol.correctOptionIds.includes(optionId) : false

    if (isCorrect) {
      const nextStreak = streak + 1
      setStreak(nextStreak)
      setMaxStreak((prevMax) => Math.max(prevMax, nextStreak))

      const comboBonus = nextStreak >= 2 ? (nextStreak - 1) * 50 : 0
      const earnedScore = 100 + comboBonus
      setTotalXp((prev) => prev + earnedScore)

      if (!isMuted) {
        audioFX.playCorrect(nextStreak)
      }

      setFloatingFeedback({
        text:
          nextStreak >= 4
            ? `👑 +${earnedScore} XP • ${nextStreak}x ULTRA COMBO!`
            : nextStreak >= 2
            ? `🔥 +${earnedScore} XP • ${nextStreak}x STREAK!`
            : `✓ +${earnedScore} XP!`,
        isCorrect: true,
        id: Date.now(),
      })
    } else {
      setStreak(0)
      if (!isMuted) {
        audioFX.playWrong()
      }

      setFloatingFeedback({
        text: 'Streak Reset • Review Concept Below!',
        isCorrect: false,
        id: Date.now(),
      })
    }
  }

  const handleRestartFreshAttempt = () => {
    const nextRound = attemptRound + 1
    setAttemptRound(nextRound)
    setCurrentQuestionIndex(0)
    setUserSelectedAnswers({})
    setAssessmentResult(null)
    setTimeRemainingSeconds(blueprint.durationMinutes * 60)
    setStreak(0)
    setTotalXp(0)
    setFloatingFeedback(null)

    // Reshuffle question options using new attempt seed
    if (questions && questions.length > 0) {
      const { questions: balanced } = shuffleAndBalanceOptions(
        questions,
        solutions || [],
        Date.now() + nextRound * 1000
      )
      setActiveQuestionsList(balanced)
    }
  }

  const handleSubmitAssessment = () => {
    const submittedAnswers: SubmittedAnswer[] = activeList.map((q) => ({
      questionId: q.id,
      selectedOptionIds: userSelectedAnswers[q.id] ? [userSelectedAnswers[q.id]] : [],
      timeSpentSeconds: 30,
    }))

    const result = evaluateAssessmentAttempt({
      attemptId: `att_run_${Date.now()}`,
      blueprint,
      learnerId: 'anonymous_learner',
      questions: activeList,
      solutions: solutionsMap,
      submittedAnswers,
    })

    setAssessmentResult(result)

    if (!isMuted) {
      audioFX.playFanfare()
    }

    // Save completed status locally
    try {
      const stored = localStorage.getItem('talentxcel_free_subjects_completed')
      const completed = stored ? JSON.parse(stored) : {}
      const subjectKey = blueprint.subjectId.replace('subj_g4_', '')
      completed[subjectKey] = true
      localStorage.setItem('talentxcel_free_subjects_completed', JSON.stringify(completed))
    } catch {
      // ignore
    }

    // Sync to Supabase academic intelligence engine (Attempts, Mastery & Error DNA)
    fetch('/api/academic/assessment-attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assessmentType: 'chapter_diagnostic',
        referenceId: blueprint.id,
        subjectCode: blueprint.subjectId,
        totalQuestions: activeList.length,
        correctAnswers: result.correctCount,
        scorePercentage: result.percentage,
        durationSeconds: Math.max(10, (blueprint.durationMinutes * 60) - timeRemainingSeconds),
        conceptId: activeList[0]?.topicId ? `conc_${activeList[0].topicId}` : undefined,
        evaluations: result.evaluations.map((ev) => {
          const q = activeList.find((item) => item.id === ev.questionId)
          return {
            questionId: ev.questionId,
            isCorrect: ev.isCorrect,
            userAnswer: ev.userAnswer,
            correctAnswer: ev.correctAnswer,
            conceptId: q?.topicId ? `conc_${q.topicId}` : undefined,
            errorType: 'conceptual_misunderstanding',
            questionStem: q?.questionText || `Question ${ev.questionId}`,
            explanation: ev.explanation,
            remedial: ev.keyPoint || 'Review core chapter principles and definitions.',
          }
        }),
        weakTopics: result.weakTopics,
      }),
    }).catch((err) => {
      console.warn('[Test Runner] Diagnostic sync warning:', err)
    })

    // Telemetry log
    fetch('/api/analytics/funnel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventName: 'free_test_completed',
        domain: 'assessment',
        sessionId: `sess_${Date.now()}`,
        metadata: {
          blueprintId: blueprint.id,
          scoreObtained: result.scoreObtained,
          percentage: result.percentage,
          totalXpEarned: totalXp,
          maxStreakAchieved: maxStreak,
        },
      }),
    }).catch(() => {})
  }

  const handleSendLeadReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leadStudentName || !leadParentPhone) return

    setIsSubmittingLead(true)
    try {
      await fetch('/api/assessment/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: leadStudentName,
          parentPhone: leadParentPhone,
          parentEmail: leadParentEmail || undefined,
          classGrade: blueprint.title,
          subject: blueprint.subjectId,
          scoreObtained: assessmentResult?.scoreObtained,
          percentage: assessmentResult?.percentage,
        }),
      })
      setLeadSubmitted(true)
    } catch {
      setLeadSubmitted(true)
    } finally {
      setIsSubmittingLead(false)
    }
  }

  const currentQ = activeList[currentQuestionIndex]
  const currentSolution = currentQ ? solutionsMap.get(currentQ.id) : null
  const selectedOptId = currentQ ? userSelectedAnswers[currentQ.id] : undefined
  const isSelectedOptCorrect =
    currentSolution && selectedOptId
      ? currentSolution.correctOptionIds.includes(selectedOptId)
      : false

  const progressPercentage = Math.round(((currentQuestionIndex + 1) / activeList.length) * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] max-w-6xl bg-white rounded-none sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-extrabold text-base tracking-tight text-slate-900 shrink-0">
              Talent<span className="text-blue-600">Xcel</span>
            </span>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
              {blueprint.title}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!assessmentResult && (
              <>
                {/* Live Combo Streak Pill */}
                {streak > 1 && (
                  <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 text-slate-950 rounded-lg text-xs font-black shadow-xs animate-bounce">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span>{streak}x COMBO!</span>
                  </div>
                )}

                {/* Live XP Pill */}
                <div className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{totalXp} XP</span>
                </div>

                {/* Live Countdown Timer */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs font-semibold shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  <span>{formatTimer(timeRemainingSeconds)}</span>
                </div>

                {/* Audio Mute/Unmute Toggle */}
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                  title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                  aria-label="Toggle Sound Effects"
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-blue-600" />}
                </button>

                <span className="text-xs font-bold text-slate-700 hidden sm:inline">
                  {currentQuestionIndex + 1} / {activeList.length}
                </span>
              </>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              aria-label="Close test runner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Animated Progress Bar */}
        {!assessmentResult && (
          <div className="w-full bg-slate-100 h-1.5 overflow-hidden shrink-0">
            <div
              className="bg-blue-600 h-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {assessmentResult ? (
            /* SCORECARD & EVALUATION VIEW WITH GAMIFIED 3-STAR MASTERY AND ₹499 HIGHLIGHT */
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Arcade Header Score Card with 3-Star Rating */}
              <div className="text-center space-y-3 pb-6 border-b border-slate-100">
                {/* 3-Star Animation Meter */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  {[1, 2, 3].map((starIdx) => {
                    const starThreshold = starIdx === 1 ? 0 : starIdx === 2 ? 60 : 80
                    const hasStar = assessmentResult.percentage >= starThreshold
                    return (
                      <div
                        key={starIdx}
                        className={`p-2 sm:p-2.5 rounded-2xl transition-all duration-300 ${
                          hasStar
                            ? 'bg-amber-100 text-amber-500 scale-110 shadow-sm ring-2 ring-amber-400/30'
                            : 'bg-slate-100 text-slate-300'
                        }`}
                      >
                        <Star className={`w-7 h-7 sm:w-8 sm:h-8 ${hasStar ? 'fill-amber-400' : 'fill-none'}`} />
                      </div>
                    )
                  })}
                </div>

                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-black uppercase tracking-wider">
                    <Trophy className="w-3.5 h-3.5 text-indigo-600" />
                    <span>
                      {assessmentResult.percentage >= 80
                        ? 'Mastery Level: CBSE Grandmaster'
                        : assessmentResult.percentage >= 60
                        ? 'Skilled Level: Analytical Challenger'
                        : 'Foundational Level: Concept Builder'}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {assessmentResult.passed ? 'Level Conquered Successfully!' : 'Diagnostic Attempt Completed'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                    Full Cognitive Derivations &amp; NCERT Syllabus Breakdown • Instant Verified Scoring
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Badge className="bg-emerald-600 text-white text-xs px-3 py-1 font-bold">
                    Score: {assessmentResult.scoreObtained} / {assessmentResult.maxMarks} Marks ({assessmentResult.percentage}%)
                  </Badge>
                  <Badge className="bg-indigo-600 text-white text-xs px-3 py-1 font-bold">
                    ⭐ +{totalXp > 0 ? totalXp : assessmentResult.correctCount * 100} XP Earned
                  </Badge>
                  {maxStreak > 1 && (
                    <Badge className="bg-amber-500 text-slate-950 text-xs px-3 py-1 font-black">
                      🔥 Best Streak: {maxStreak}x Combo
                    </Badge>
                  )}
                  <Badge className="bg-blue-600 text-white text-xs px-3 py-1 font-bold">
                    ✓ {assessmentResult.correctCount} Correct • ✕ {assessmentResult.incorrectCount} Incorrect
                  </Badge>
                  {assessmentResult.earnedPassCredits > 0 && (
                    <Badge className="bg-amber-500 text-slate-950 text-xs px-3 py-1 font-bold">
                      ★ ₹{assessmentResult.earnedPassCredits} Pass Credits Earned!
                    </Badge>
                  )}
                </div>
              </div>

              {/* Payment Gate for Full Results & Next Test Activation */}
              {!isResultsUnlocked && (
                <div className="rounded-2xl border-2 border-blue-600/30 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 text-center space-y-4 shadow-sm">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Test Graded · Ready to Unlock</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Unlock Your Full Score, Percentile &amp; Step-by-Step Solutions
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Complete a quick UPI payment to reveal your detailed scorecard and activate your next practice tests.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <Link
                      href="/auth/login?next=/assessment"
                      className="inline-flex items-center justify-center bg-[#245BFF] hover:bg-[#1D4ED8] text-white font-bold text-xs h-10 px-5 rounded-xl shadow-md"
                    >
                      Sign In Free to Save Score
                    </Link>
                    <Button
                      onClick={() => setInlineCheckoutProductId('prod_assess_preboard_49')}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 px-5 rounded-xl shadow-md"
                    >
                      Unlock All Solutions &amp; 30-Day Pack (₹49)
                    </Button>
                    <Button
                      onClick={() => setInlineCheckoutProductId('prod_assess_plus')}
                      variant="outline"
                      className="border-blue-300 text-blue-700 hover:bg-blue-50 font-bold text-xs h-10 px-5 rounded-xl"
                    >
                      Plus Pack · 12 Tests (₹499)
                    </Button>
                  </div>
                </div>
              )}

              {/* Cognitive Pillars & Skill Radar Gauges */}
              <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 ${!isResultsUnlocked ? 'blur-sm pointer-events-none select-none opacity-60' : ''}`}>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Accuracy</span>
                  <p className="text-lg font-black text-slate-900">{assessmentResult.percentage}%</p>
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    {assessmentResult.percentage >= 70 ? 'High Precision' : 'Needs Practice'}
                  </span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Logic Acuity</span>
                  <p className="text-lg font-black text-indigo-600">
                    {assessmentResult.percentage >= 60 ? 'Strong' : 'Developing'}
                  </p>
                  <span className="text-[10px] text-slate-500 font-medium">Concept application</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">National Percentile</span>
                  <p className="text-lg font-black text-blue-600">
                    {assessmentResult.percentage >= 80 ? 'Top 15%' : assessmentResult.percentage >= 60 ? 'Top 35%' : 'Top 50%'}
                  </p>
                  <span className="text-[10px] text-slate-500 font-medium">Class cohort estimate</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Reward Balance</span>
                  <p className="text-lg font-black text-amber-600">₹{assessmentResult.earnedPassCredits}</p>
                  <span className="text-[10px] text-amber-700 font-medium">100% discount eligible</span>
                </div>
              </div>

              {/* LEVER 1: LOGIQIDS-STYLE PARENT LEAD CAPTURE & WHATSAPP PDF DIAGNOSTIC REPORT */}
              <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-lg border border-indigo-700/40 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 max-w-xl">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Instant Parent WhatsApp / Email Dispatch</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                      Get Your Child’s Full Cognitive Gap &amp; Board Readiness Report (PDF)
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Includes topic-wise strengths, step-by-step revision flashcards, and personalized chapter focus areas mapped to CBSE/ICSE.
                    </p>
                  </div>
                  <div className="hidden sm:block shrink-0">
                    <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                      <FileText className="w-8 h-8 text-emerald-400" />
                    </div>
                  </div>
                </div>

                {leadSubmitted ? (
                  <div className="bg-emerald-500/20 border border-emerald-500/40 rounded-xl p-4 flex items-center gap-3 text-emerald-200 text-xs">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-white text-sm">Report Dispatched!</p>
                      <p>Check your WhatsApp message and inbox shortly for the full diagnostic breakdown.</p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendLeadReport} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <input
                      type="text"
                      placeholder="Student's Name *"
                      value={leadStudentName}
                      onChange={(e) => setLeadStudentName(e.target.value)}
                      required
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-400"
                    />
                    <input
                      type="tel"
                      placeholder="Parent's WhatsApp / Phone *"
                      value={leadParentPhone}
                      onChange={(e) => setLeadParentPhone(e.target.value)}
                      required
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-400"
                    />
                    <Button
                      type="submit"
                      disabled={isSubmittingLead}
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs h-10 rounded-xl flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingLead ? 'Sending...' : 'Send Free PDF Report'}</span>
                    </Button>
                  </form>
                )}
              </div>

              {/* Day 1 Paid Entitlement Direct Unlock (WITH HIGHLY PROMINENT ₹499 PLUS PACK) */}
              <div className="p-5 bg-gradient-to-br from-blue-50/90 via-indigo-50/70 to-slate-50 rounded-2xl border-2 border-blue-200 space-y-3.5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-600 text-white text-[10px] font-bold">Instant Assessment Access</Badge>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Unlock Full-Length Chapter Mock Tests &amp; AI Diagnostic Analytics
                    </h4>
                  </div>
                  <Link href="/plans" onClick={onClose} className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1">
                    All Plans <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  {/* ₹20 Single Mock */}
                  <button
                    onClick={() => {
                      onClose()
                      onUnlockPaidPack?.('prod_assess_single')
                    }}
                    className="p-3.5 bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs group"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-slate-900">Single Test</span>
                      <span className="text-xs font-black text-slate-700">₹20</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">1 Full Chapter Mock • Instant</p>
                    <div className="mt-2 text-[10px] font-bold text-blue-600 flex items-center gap-0.5">
                      Unlock Now <ChevronRight className="w-3 h-3" />
                    </div>
                  </button>

                  {/* ₹299 Starter Pack */}
                  <button
                    onClick={() => {
                      onClose()
                      onUnlockPaidPack?.('prod_assess_starter')
                    }}
                    className="p-3.5 bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs group"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-slate-900">Starter Pack</span>
                      <span className="text-xs font-black text-slate-700">₹299</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">5 Full Tests across subjects • 30d</p>
                    <div className="mt-2 text-[10px] font-bold text-blue-600 flex items-center gap-0.5">
                      Unlock Now <ChevronRight className="w-3 h-3" />
                    </div>
                  </button>

                  {/* ₹499 Plus Pack (MOST POPULAR HIGHLIGHTED) */}
                  <button
                    onClick={() => {
                      onClose()
                      onUnlockPaidPack?.('prod_assess_plus')
                    }}
                    className="relative p-3.5 bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-2 border-blue-400 rounded-xl text-left transition-all shadow-md hover:shadow-lg hover:scale-[1.02] ring-2 ring-blue-500/30 group"
                  >
                    <div className="absolute -top-2.5 right-3 bg-amber-400 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      ⭐ Most Popular
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-black text-xs text-white">Plus Pack</span>
                      <span className="text-sm font-black text-amber-300">₹499</span>
                    </div>
                    <p className="text-[10px] text-blue-100 mt-1 line-clamp-1 font-medium">12 Full Tests + Aptitude • 60 Days</p>
                    <div className="mt-2 text-[10px] font-black text-white bg-white/20 hover:bg-white/30 rounded-lg py-1 px-2 text-center flex items-center justify-center gap-1">
                      Unlock Plus (₹499) <ArrowRight className="w-3 h-3" />
                    </div>
                  </button>

                  {/* ₹999 Annual Pro Pass */}
                  <button
                    onClick={() => {
                      onClose()
                      onUnlockPaidPack?.('prod_assess_pro')
                    }}
                    className="p-3.5 bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs group"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-slate-900">Annual Pass</span>
                      <span className="text-xs font-black text-slate-700">₹999</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">Unlimited Mock Tests • 365 Days</p>
                    <div className="mt-2 text-[10px] font-bold text-blue-600 flex items-center gap-0.5">
                      Unlock Now <ChevronRight className="w-3 h-3" />
                    </div>
                  </button>
                </div>
              </div>

              {/* Step-by-Step Question Review */}
              <div className="space-y-4 pt-2">
                <h3 className="font-bold text-slate-900 text-sm flex items-center justify-between">
                  <span>Question-Wise Step-by-Step Solutions</span>
                  <Badge variant="outline" className="text-xs">
                    {assessmentResult.evaluations.length} Questions Graded
                  </Badge>
                </h3>

                <div className="space-y-4">
                  {assessmentResult.evaluations.map((ev, idx) => (
                    <div
                      key={ev.questionId}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5 text-xs text-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">Question {idx + 1}</span>
                        {ev.isCorrect ? (
                          <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold">
                            ✓ Correct (+{ev.marksAwarded} Marks)
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-100 text-rose-800 border-none font-bold">
                            ✕ Incorrect ({ev.marksAwarded} Marks)
                          </Badge>
                        )}
                      </div>

                      <p className="font-medium text-slate-800">
                        {activeList.find((q) => q.id === ev.questionId)?.questionText || `Question ${idx + 1}`}
                      </p>

                      <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1">
                        <p className="font-semibold text-slate-900">Verified Explanation:</p>
                        <p className="text-slate-600">{ev.explanation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <Button
                  onClick={handleRestartFreshAttempt}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Another Round (Fresh Questions)</span>
                </Button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `I just scored ${assessmentResult.percentage}% on TalentXcel! Try this free 5-minute diagnostic test: https://talentxcel.net/assessment`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 rounded-md shadow-xs"
                >
                  <span>Challenge Friends on WhatsApp</span>
                </a>

                <Button onClick={onClose} variant="outline" className="text-slate-700 font-semibold text-xs border-slate-300">
                  Close Scorecard
                </Button>
              </div>
            </div>
          ) : (
            /* ACTIVE SPLIT-SCREEN & GAMIFIED TEST RUNNER */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6">
              {/* Left Column: Question & Options */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Question {currentQuestionIndex + 1} of {activeList.length}</span>
                      {streak >= 2 && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          🔥 {streak}x
                        </span>
                      )}
                    </span>
                    <span className="font-semibold text-slate-600 truncate max-w-[200px]">
                      {currentQ.topicId}
                    </span>
                  </div>

                  {/* Floating Gamified Score Feedback Banner */}
                  {floatingFeedback && (
                    <div
                      key={floatingFeedback.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-bold animate-in fade-in slide-in-from-top-1 duration-150 ${
                        floatingFeedback.isCorrect
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          : 'bg-amber-50 text-amber-900 border-amber-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {floatingFeedback.isCorrect ? (
                          <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
                        ) : (
                          <Zap className="w-4 h-4 text-amber-600" />
                        )}
                        <span>{floatingFeedback.text}</span>
                      </div>
                      {floatingFeedback.isCorrect && streak >= 2 && (
                        <Badge className="bg-amber-500 text-slate-950 font-black text-[10px] px-2 py-0">
                          COMBO BONUS
                        </Badge>
                      )}
                    </div>
                  )}

                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {currentQ.questionText}
                  </h3>

                  {/* Finger-friendly Options with Balanced Shuffling */}
                  <div className="space-y-3 pt-2">
                    {currentQ.options.map((opt) => {
                      const isSelected = selectedOptId === opt.id
                      const isCorrect = currentSolution?.correctOptionIds.includes(opt.id)

                      let optClass = 'bg-white border-slate-200 text-slate-800 hover:border-blue-400 active:scale-[0.99]'
                      if (isSelected) {
                        if (isCorrect) {
                          optClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium ring-2 ring-emerald-500/30'
                        } else {
                          optClass = 'bg-rose-50 border-rose-500 text-rose-950 font-medium ring-2 ring-rose-500/30'
                        }
                      } else if (selectedOptId && isCorrect) {
                        // After answering wrong, reveal the correct option subtly
                        optClass = 'bg-emerald-50/40 border-emerald-300 text-emerald-900 border-dashed'
                      }

                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleSelectOption(currentQ.id, opt.id)}
                          className={`w-full min-h-[52px] flex items-center justify-between p-3.5 sm:p-4 rounded-xl border text-left text-xs sm:text-sm transition-all shadow-2xs ${optClass}`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                isSelected && isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : isSelected
                                  ? 'bg-rose-600 text-white'
                                  : selectedOptId && isCorrect
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <span className="leading-relaxed">{opt.text}</span>
                          </div>

                          {isSelected && isCorrect && (
                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 ml-2">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                          {isSelected && !isCorrect && (
                            <div className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 ml-2">
                              <X className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* Instant Feedback Pill */}
                  {selectedOptId && (
                    <div
                      className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                        isSelectedOptCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {isSelectedOptCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-emerald-950">Correct! Keep the streak going!</p>
                            <p className="text-emerald-800 mt-0.5">{currentSolution?.explanation}</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-rose-950">Not quite right</p>
                            <p className="text-rose-800 mt-0.5">
                              {currentSolution?.explanation || 'Check the step-by-step guidance to understand the core concept!'}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Mobile Guidance Expand Button */}
                  <div className="block lg:hidden pt-2">
                    <button
                      onClick={() => setIsMobileGuidanceOpen(!isMobileGuidanceOpen)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isMobileGuidanceOpen ? 'Hide Explanation' : 'View Step-by-Step Guidance'}</span>
                    </button>
                  </div>

                  {/* Mobile Guidance Dropdown Drawer */}
                  {isMobileGuidanceOpen && (
                    <div className="block lg:hidden p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                      <p className="font-bold text-slate-900">Step-by-Step Derivation:</p>
                      {currentSolution?.solutionSteps && currentSolution.solutionSteps.length > 0 ? (
                        currentSolution.solutionSteps.map((step, idx) => (
                          <p key={idx} className="leading-relaxed">{step}</p>
                        ))
                      ) : (
                        <p className="text-slate-500">{currentSolution?.explanation || 'Select an option to see derivation.'}</p>
                      )}
                      {currentSolution?.keyPoint && (
                        <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-amber-950 text-[11px] font-medium">
                          <strong>Key Takeaway:</strong> {currentSolution.keyPoint}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Question Navigator & Action Buttons */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentQuestionIndex === 0}
                      onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                      className="font-semibold text-xs border-slate-200"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                      Previous
                    </Button>

                    <div className="flex items-center gap-1">
                      {activeList.map((q, idx) => {
                        const isAnswered = !!userSelectedAnswers[q.id]
                        const isCurrent = idx === currentQuestionIndex
                        return (
                          <button
                            key={q.id}
                            onClick={() => setCurrentQuestionIndex(idx)}
                            className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                              isCurrent
                                ? 'bg-slate-900 text-white scale-105 shadow-xs'
                                : isAnswered
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        )
                      })}
                    </div>

                    {currentQuestionIndex < activeList.length - 1 ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          setCurrentQuestionIndex((prev) =>
                            Math.min(activeList.length - 1, prev + 1)
                          )
                        }
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                      >
                        Next
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={handleSubmitAssessment}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                      >
                        Submit Test
                        <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Step-by-Step Explanation & Hints (Desktop View) */}
              <div className="hidden lg:block lg:col-span-5 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
                  <div className="flex items-center border-b border-slate-200 pb-2 gap-3 text-xs font-bold">
                    <button
                      onClick={() => setActiveTab('explanation')}
                      className={`pb-1 border-b-2 transition-all ${
                        activeTab === 'explanation'
                          ? 'border-blue-600 text-blue-600 font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Explanation
                    </button>
                    <button
                      onClick={() => setActiveTab('hint')}
                      className={`pb-1 border-b-2 transition-all ${
                        activeTab === 'hint'
                          ? 'border-blue-600 text-blue-600 font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Socratic Hint
                    </button>
                    <button
                      onClick={() => setActiveTab('related')}
                      className={`pb-1 border-b-2 transition-all ${
                        activeTab === 'related'
                          ? 'border-blue-600 text-blue-600 font-extrabold'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Syllabus Mapping
                    </button>
                  </div>

                  {activeTab === 'explanation' && (
                    <div className="space-y-3 text-xs text-slate-700">
                      <p className="font-bold text-slate-900">Step-by-Step Guidance:</p>
                      <div className="space-y-1.5">
                        {currentSolution && currentSolution.solutionSteps && currentSolution.solutionSteps.length > 0 ? (
                          currentSolution.solutionSteps.map((step, idx) => (
                            <p key={idx} className="leading-relaxed">
                              {step}
                            </p>
                          ))
                        ) : (
                          <p className="text-slate-500 italic">
                            {currentSolution?.explanation || 'Select an option to reveal step-by-step guidance.'}
                          </p>
                        )}
                      </div>

                      {currentSolution?.keyPoint && (
                        <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 space-y-1 mt-3">
                          <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px] uppercase tracking-wide">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                            <span>Key Takeaway</span>
                          </div>
                          <p className="text-[11px] text-amber-950 font-medium">
                            {currentSolution.keyPoint}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'hint' && (
                    <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200 text-xs text-blue-950 space-y-2">
                      <p className="font-bold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        <span>Socratic Hint:</span>
                      </p>
                      <p>
                        Break down the problem into fundamental definitions. Review the units and verify your calculations before finalizing.
                      </p>
                    </div>
                  )}

                  {activeTab === 'related' && (
                    <div className="space-y-2 text-xs text-slate-600">
                      <p className="font-bold text-slate-800">Connected Curriculum Lessons:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Standard Board Curriculum Topic: {currentQ.topicId}</li>
                        <li>Verified National Syllabus Benchmark</li>
                        <li>Stepwise Mastery &amp; Problem Solving</li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <RazorpayCheckoutModal
        isOpen={Boolean(inlineCheckoutProductId)}
        onClose={() => setInlineCheckoutProductId(null)}
        productId={inlineCheckoutProductId}
        onSuccess={() => {
          if (typeof window !== 'undefined') {
            localStorage.setItem('tx_unlocked_pack', 'true')
          }
          setIsResultsUnlocked(true)
          setInlineCheckoutProductId(null)
        }}
      />
    </div>
  )
}
