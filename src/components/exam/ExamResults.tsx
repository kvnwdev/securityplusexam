'use client'

import { useState } from 'react'
import { CheckCircleIcon, XCircleIcon, ChartBarIcon } from '@heroicons/react/24/outline'
import QuestionRenderer from '../questions/QuestionRenderer'
import type { Question, ExamSession } from '@/lib/types'
import { EXAM_DOMAINS } from '@/lib/constants'

interface ExamResultsProps {
  session: ExamSession
  questions: Question[]
  userAnswers: Record<string, any>
  onRestart: () => void
  onReviewQuestion: (questionId: string) => void
}

interface DomainResult {
  domain: string
  correct: number
  total: number
  percentage: number
}

export default function ExamResults({
  session,
  questions,
  userAnswers,
  onRestart,
  onReviewQuestion
}: ExamResultsProps) {
  const [selectedTab, setSelectedTab] = useState<'overview' | 'review'>('overview')
  const [reviewQuestionId, setReviewQuestionId] = useState<string | null>(null)

  const calculateResults = () => {
    let totalCorrect = 0
    const domainResults = new Map<string, { correct: number; total: number }>()

    questions.forEach(question => {
      const userAnswer = userAnswers[question.id]
      const isCorrect = checkAnswer(question, userAnswer)
      
      if (isCorrect) totalCorrect++

      // Track by domain
      const domainKey = question.domain
      if (!domainResults.has(domainKey)) {
        domainResults.set(domainKey, { correct: 0, total: 0 })
      }
      const domainStat = domainResults.get(domainKey)!
      domainStat.total++
      if (isCorrect) domainStat.correct++
    })

    const overallPercentage = (totalCorrect / questions.length) * 100
    const scaledScore = Math.round(100 + (overallPercentage / 100) * 800) // 100-900 scale

    const domainBreakdown: DomainResult[] = Array.from(domainResults.entries()).map(
      ([domain, stats]) => ({
        domain: EXAM_DOMAINS[domain as keyof typeof EXAM_DOMAINS]?.name || domain,
        correct: stats.correct,
        total: stats.total,
        percentage: (stats.correct / stats.total) * 100
      })
    )

    return {
      totalCorrect,
      totalQuestions: questions.length,
      overallPercentage,
      scaledScore,
      domainBreakdown,
      passed: scaledScore >= 750
    }
  }

  const checkAnswer = (question: Question, userAnswer: any): boolean => {
    if (!userAnswer) return false

    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return question.correctAnswers.includes(userAnswer)
      
      case 'MULTIPLE_RESPONSE':
        const userAnswers = Array.isArray(userAnswer) ? userAnswer : []
        const correctAnswers = question.correctAnswers
        return (
          userAnswers.length === correctAnswers.length &&
          userAnswers.every(answer => correctAnswers.includes(answer))
        )
      
      case 'DRAG_DROP':
        // For drag-drop, check if all zones have correct items
        const config = question.pbqConfig?.config as any
        if (!config?.zones) return false
        
        return config.zones.every((zone: any) => {
          const userItems = userAnswer[zone.id] || []
          return (
            zone.correctItems.length === userItems.length &&
            zone.correctItems.every((item: string) => userItems.includes(item))
          )
        })
      
      default:
        return false
    }
  }

  const results = calculateResults()

  const getScoreColor = (score: number) => {
    if (score >= 750) return 'text-green-600'
    if (score >= 600) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 75) return 'bg-green-500'
    if (percentage >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  if (reviewQuestionId) {
    const question = questions.find(q => q.id === reviewQuestionId)
    if (!question) return null

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">Question Review</h1>
            <button
              onClick={() => setReviewQuestionId(null)}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              Back to Results
            </button>
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto p-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <QuestionRenderer
              question={question}
              answer={userAnswers[question.id]}
              onAnswerChange={() => {}} // Read-only
              showExplanation={true}
              disabled={true}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-gray-900">Exam Results</h1>
            <div className="mt-4 flex space-x-8">
              <button
                onClick={() => setSelectedTab('overview')}
                className={`pb-2 border-b-2 transition-colors ${
                  selectedTab === 'overview'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setSelectedTab('review')}
                className={`pb-2 border-b-2 transition-colors ${
                  selectedTab === 'review'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Review Questions
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedTab === 'overview' ? (
          <div className="space-y-6">
            {/* Overall Score */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="text-center">
                <div className={`text-6xl font-bold ${getScoreColor(results.scaledScore)}`}>
                  {results.scaledScore}
                </div>
                <div className="text-xl text-gray-600 mt-2">
                  {results.totalCorrect}/{results.totalQuestions} correct ({results.overallPercentage.toFixed(1)}%)
                </div>
                <div className={`mt-4 inline-flex items-center px-4 py-2 rounded-full text-lg font-semibold ${
                  results.passed
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {results.passed ? (
                    <>
                      <CheckCircleIcon className="h-6 w-6 mr-2" />
                      Passed
                    </>
                  ) : (
                    <>
                      <XCircleIcon className="h-6 w-6 mr-2" />
                      Not Passed
                    </>
                  )}
                </div>
                <div className="text-sm text-gray-500 mt-2">
                  Passing score: 750
                </div>
              </div>
            </div>

            {/* Domain Breakdown */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <ChartBarIcon className="h-5 w-5 mr-2" />
                Performance by Domain
              </h2>
              <div className="space-y-4">
                {results.domainBreakdown.map((domain, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">
                        {domain.domain}
                      </span>
                      <span className="text-sm text-gray-600">
                        {domain.correct}/{domain.total} ({domain.percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${getPercentageColor(domain.percentage)}`}
                        style={{ width: `${domain.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-4">
              <button
                onClick={onRestart}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Take Another Exam
              </button>
              <button
                onClick={() => setSelectedTab('review')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Review Questions
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Question Review</h2>
            </div>
            <div className="divide-y divide-gray-200">
              {questions.map((question, index) => {
                const userAnswer = userAnswers[question.id]
                const isCorrect = checkAnswer(question, userAnswer)
                const isAnswered = userAnswer !== undefined

                return (
                  <div key={question.id} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          {isAnswered ? (
                            isCorrect ? (
                              <CheckCircleIcon className="h-6 w-6 text-green-500" />
                            ) : (
                              <XCircleIcon className="h-6 w-6 text-red-500" />
                            )
                          ) : (
                            <div className="h-6 w-6 rounded-full border-2 border-gray-300" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            Question {index + 1}
                          </div>
                          <div className="text-sm text-gray-500">
                            {question.domain.replace(/_/g, ' ')} • {question.type.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setReviewQuestionId(question.id)}
                        className="px-4 py-2 text-sm text-blue-600 hover:text-blue-700"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}