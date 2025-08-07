'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from '@heroicons/react/24/outline'
import QuestionRenderer from '../questions/QuestionRenderer'
import type { Question, ExamSession } from '~/lib/types'

interface ExamInterfaceProps {
  session: ExamSession
  onAnswerChange: (questionId: string, answer: any) => void
  onSubmit: () => void
  onNext: () => void
  onPrevious: () => void
  onQuestionSelect: (index: number) => void
}

export default function ExamInterface({
  session,
  onAnswerChange,
  onSubmit,
  onNext,
  onPrevious,
  onQuestionSelect
}: ExamInterfaceProps) {
  const [timeRemaining, setTimeRemaining] = useState(session.timeRemaining || 5400) // 90 minutes default
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  
  const currentQuestion = session.questions[session.currentQuestionIndex]
  const currentAnswer = session.answers[currentQuestion?.id]
  const isLastQuestion = session.currentQuestionIndex === session.questions.length - 1
  const isFirstQuestion = session.currentQuestionIndex === 0

  // Timer for exam mode
  useEffect(() => {
    if (session.mode !== 'exam' || timeRemaining <= 0) return

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          onSubmit() // Auto-submit when time runs out
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [session.mode, timeRemaining, onSubmit])

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const getAnsweredCount = () => {
    return Object.keys(session.answers).length
  }

  const handleAnswerChange = (answer: any) => {
    onAnswerChange(currentQuestion.id, answer)
  }

  const handleNext = () => {
    if (isLastQuestion) {
      setShowSubmitConfirm(true)
    } else {
      onNext()
    }
  }

  const isTimeRunningOut = timeRemaining <= 300 && session.mode === 'exam' // 5 minutes warning

  if (!currentQuestion) {
    return <div>No questions available</div>
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-semibold text-gray-900">
              {session.mode === 'exam' ? 'Practice Exam' : 'Study Session'}
            </h1>
            {session.domain && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                {session.domain.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="text-sm text-gray-600">
              Question {session.currentQuestionIndex + 1} of {session.questions.length}
            </div>
            <div className="text-sm text-gray-600">
              Answered: {getAnsweredCount()}/{session.questions.length}
            </div>
            {session.mode === 'exam' && (
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-lg ${
                isTimeRunningOut ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-700'
              }`}>
                <ClockIcon className="h-4 w-4" />
                <span className="font-mono">{formatTime(timeRemaining)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Question Navigation (Exam Mode) */}
      {session.mode === 'exam' && (
        <div className="bg-white border-b border-gray-200 px-6 py-3">
          <div className="flex flex-wrap gap-2">
            {session.questions.map((_, index) => {
              const isAnswered = session.answers[session.questions[index].id] !== undefined
              const isCurrent = index === session.currentQuestionIndex
              
              return (
                <button
                  key={index}
                  onClick={() => onQuestionSelect(index)}
                  className={`w-8 h-8 rounded text-sm font-medium transition-colors ${
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : isAnswered
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {index + 1}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                  {currentQuestion.type.replace(/_/g, ' ')}
                </span>
                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                  {currentQuestion.difficulty}
                </span>
              </div>
              
              {session.mode === 'study' && (
                <div className="text-sm text-gray-500">
                  Domain: {currentQuestion.domain.replace(/_/g, ' ')}
                </div>
              )}
            </div>

            <QuestionRenderer
              question={currentQuestion}
              answer={currentAnswer}
              onAnswerChange={handleAnswerChange}
              showExplanation={session.mode === 'study' && currentAnswer !== undefined}
              disabled={false}
            />
          </div>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <button
            onClick={onPrevious}
            disabled={isFirstQuestion}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              isFirstQuestion
                ? 'text-gray-400 cursor-not-allowed'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <div className="flex space-x-3">
            {session.mode === 'exam' && (
              <button
                onClick={() => setShowSubmitConfirm(true)}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Submit Exam
              </button>
            )}
            
            <button
              onClick={handleNext}
              className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <span>{isLastQuestion ? 'Finish' : 'Next'}</span>
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Submit Exam
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to submit your exam? You have answered{' '}
              {getAnsweredCount()} out of {session.questions.length} questions.
              {getAnsweredCount() < session.questions.length && (
                <span className="text-red-600 font-medium">
                  {' '}Unanswered questions will be marked as incorrect.
                </span>
              )}
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={onSubmit}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}