'use client'

import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import { Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type {
  AuthorizedQuestion,
  AssessmentBlueprint,
  ConfidentialQuestionSolution,
} from '@/packages/core/src/types'

const TestRunnerModal = dynamic(
  () => import('@/components/assessment/test-runner-modal').then((m) => m.TestRunnerModal),
  { ssr: false }
)

interface QuickMockTriggerProps {
  classNum: number
  subjectCode?: string
  boardCode?: string
  label?: string
  className?: string
}

export function QuickMockTrigger({
  classNum,
  subjectCode = 'math',
  boardCode = 'CBSE',
  label = 'Start 5-Question Timed Mock',
  className = '',
}: QuickMockTriggerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [blueprint, setBlueprint] = useState<AssessmentBlueprint | null>(null)
  const [questions, setQuestions] = useState<AuthorizedQuestion[]>([])
  const [solutions, setSolutions] = useState<ConfidentialQuestionSolution[]>([])

  const handleLaunch = async () => {
    const { getClassDiagnosticPackage } = await import('@/lib/assessment/class-diagnostic-engine')
    const pkg = getClassDiagnosticPackage(classNum, subjectCode, boardCode, Date.now())
    setBlueprint(pkg.blueprint)
    setQuestions(pkg.questions)
    setSolutions(pkg.solutions)
    setIsOpen(true)
  }

  return (
    <>
      <Button
        type="button"
        onClick={handleLaunch}
        className={`bg-[#245BFF] hover:bg-[#1D4ED8] text-white font-semibold text-xs sm:text-sm h-10 px-5 rounded-xl shadow-sm inline-flex items-center gap-2 cursor-pointer ${className}`}
      >
        <Play className="w-3.5 h-3.5 fill-current" />
        <span>{label}</span>
      </Button>

      <TestRunnerModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        blueprint={blueprint}
        questions={questions}
        solutions={solutions}
      />
    </>
  )
}
