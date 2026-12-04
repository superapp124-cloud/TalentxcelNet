'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { Timer, Zap, ArrowRight, CheckCircle2, RotateCcw, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const SAMPLE_WAT_WORDS = [
  {
    word: 'COURAGE',
    olq: 'Courage & Initiative',
    modelResponse: 'Courageous leaders take calculated risks to protect their team.',
  },
  {
    word: 'RESPONSIBILITY',
    olq: 'Sense of Responsibility',
    modelResponse: 'Owning outcomes builds trust and drives team success.',
  },
  {
    word: 'OBSTACLE',
    olq: 'Determination & Resourcefulness',
    modelResponse: 'Every obstacle is an opportunity to innovate and adapt.',
  },
]

export function HeroWatWidget() {
  const [index, setIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(15)
  const [isRunning, setIsRunning] = useState(false)
  const [userSentence, setUserSentence] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const current = SAMPLE_WAT_WORDS[index]

  useEffect(() => {
    if (!isRunning || submitted) return
    if (secondsLeft <= 0) {
      setIsRunning(false)
      setSubmitted(true)
      return
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [isRunning, secondsLeft, submitted])

  const handleStart = () => {
    setIsRunning(true)
    setSubmitted(false)
    setSecondsLeft(15)
    setUserSentence('')
  }

  const handleNext = () => {
    setIndex((i) => (i + 1) % SAMPLE_WAT_WORDS.length)
    setSecondsLeft(15)
    setIsRunning(false)
    setSubmitted(false)
    setUserSentence('')
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#245BFF]">
            <Zap className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-extrabold text-slate-900">Live 15s SSB WAT Drill</div>
            <div className="text-[11px] text-slate-500">Try 1 word right now — no login needed</div>
          </div>
        </div>
        <Badge
          className={`text-xs font-mono font-bold px-2.5 py-0.5 ${
            secondsLeft <= 5 && isRunning
              ? 'bg-red-100 text-red-700'
              : 'bg-slate-100 text-slate-800'
          }`}
        >
          <Timer className="h-3 w-3 mr-1 inline" />
          {secondsLeft}s
        </Badge>
      </div>

      <div className="rounded-xl bg-slate-900 text-white py-5 px-4 text-center space-y-1">
        <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
          Word {index + 1} of {SAMPLE_WAT_WORDS.length}
        </div>
        <div className="text-2xl font-black tracking-wider">{current.word}</div>
      </div>

      {!submitted ? (
        <div className="space-y-2.5">
          <input
            type="text"
            value={userSentence}
            onFocus={() => {
              if (!isRunning) setIsRunning(true)
            }}
            onChange={(e) => setUserSentence(e.target.value)}
            placeholder="Type a positive, action-oriented sentence..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#245BFF]"
          />
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <Button
                type="button"
                onClick={handleStart}
                className="flex-1 bg-[#245BFF] hover:bg-[#1D4ED8] text-white text-xs font-bold h-9 rounded-xl"
              >
                Start 15s Timer
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setIsRunning(false)
                  setSubmitted(true)
                }}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold h-9 rounded-xl"
              >
                Submit Response
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              OLQ: {current.olq}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">Officer Model: </span>
            {current.modelResponse}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleNext}
              className="text-xs font-bold h-8 px-3 rounded-lg gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Next Word
            </Button>
            <Link
              href="/competitive/ssb/psychological-battery"
              className="flex-1 inline-flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold h-8 px-3 rounded-lg"
            >
              <span>Full 60-Word Battery</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `I just tried the 15-second SSB WAT drill on TalentXcel! Test your Officer Like Qualities free: https://talentxcel.net/competitive/ssb/psychological-battery`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
            >
              <Share2 className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
