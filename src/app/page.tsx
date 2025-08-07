'use client'

import { useState } from 'react'
import ExamSetup from '@/components/exam/ExamSetup'
import ExamInterface from '@/components/exam/ExamInterface'
import ExamResults from '@/components/exam/ExamResults'
import PerformanceDashboard from '@/components/analytics/PerformanceDashboard'
import StudyProgress from '@/components/analytics/StudyProgress'
import DynamicGenerationDemo from '@/components/demo/DynamicGenerationDemo'
import { AcademicCapIcon, ChartBarIcon, ClockIcon, BeakerIcon } from '@heroicons/react/24/outline'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import type { ExamSession, Question } from '@/lib/types'
import type { Domain } from '@prisma/client'

type AppState = 'setup' | 'exam' | 'results' | 'dashboard' | 'progress' | 'demo'

export default function Home() {
  const [currentState, setCurrentState] = useState<AppState>('setup')
  const [currentSession, setCurrentSession] = useState<ExamSession | null>(null)
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({})

  // Mock data for demonstration
  const mockStats = {
    totalAnswered: 150,
    totalCorrect: 120,
    accuracy: 80,
    domainStats: [
      {
        domain: 'SECURITY_OPERATIONS' as Domain,
        questionsAnswered: 50,
        correctAnswers: 42,
        accuracy: 84,
        averageTime: 65,
        trend: 'improving' as const
      },
      {
        domain: 'THREATS_VULNERABILITIES_MITIGATIONS' as Domain,
        questionsAnswered: 35,
        correctAnswers: 26,
        accuracy: 74,
        averageTime: 72,
        trend: 'stable' as const
      }
    ],
    weeklyProgress: [
      { week: '2024-01-15', questionsAnswered: 25, accuracy: 75 },
      { week: '2024-01-22', questionsAnswered: 30, accuracy: 80 }
    ],
    studyStreak: 7,
    timeSpent: 480
  }

  const mockSessions = [
    {
      id: '1',
      date: new Date('2024-01-20'),
      domain: 'SECURITY_OPERATIONS' as Domain,
      questionsAnswered: 20,
      correctAnswers: 16,
      timeSpent: 45,
      mode: 'study' as const
    }
  ]

  const mockGoals = [
    {
      id: '1',
      title: 'Complete 100 practice questions',
      description: 'Practice across all domains',
      target: 100,
      current: 75,
      unit: 'questions',
      deadline: new Date('2024-02-01'),
      completed: false
    }
  ]

  const handleStartExam = (config: any) => {
    // In a real app, this would create a session and fetch questions
    const mockSession: ExamSession = {
      id: 'session-' + Date.now(),
      userId: 'demo-user',
      mode: config.mode,
      questions: [], // Would be populated with actual questions
      currentQuestionIndex: 0,
      answers: {},
      startedAt: new Date(),
      timeRemaining: config.timeLimit
    }
    setCurrentSession(mockSession)
    setUserAnswers({})
    setCurrentState('exam')
  }

  const handleStartStudy = (config: any) => {
    const mockSession: ExamSession = {
      id: 'session-' + Date.now(),
      userId: 'demo-user',
      mode: config.mode,
      domain: config.domain,
      questions: [], // Would be populated with actual questions
      currentQuestionIndex: 0,
      answers: {},
      startedAt: new Date()
    }
    setCurrentSession(mockSession)
    setUserAnswers({})
    setCurrentState('exam')
  }

  const handleAnswerChange = (questionId: string, answer: any) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }))
    if (currentSession) {
      setCurrentSession(prev => prev ? {
        ...prev,
        answers: { ...prev.answers, [questionId]: answer }
      } : null)
    }
  }

  const handleSubmitExam = () => {
    setCurrentState('results')
  }

  const handleNext = () => {
    if (currentSession && currentSession.currentQuestionIndex < currentSession.questions.length - 1) {
      setCurrentSession(prev => prev ? {
        ...prev,
        currentQuestionIndex: prev.currentQuestionIndex + 1
      } : null)
    }
  }

  const handlePrevious = () => {
    if (currentSession && currentSession.currentQuestionIndex > 0) {
      setCurrentSession(prev => prev ? {
        ...prev,
        currentQuestionIndex: prev.currentQuestionIndex - 1
      } : null)
    }
  }

  const handleQuestionSelect = (index: number) => {
    if (currentSession) {
      setCurrentSession(prev => prev ? {
        ...prev,
        currentQuestionIndex: index
      } : null)
    }
  }

  const handleRestartExam = () => {
    setCurrentState('setup')
    setCurrentSession(null)
    setUserAnswers({})
  }

  const handleDomainFocus = (domain: Domain) => {
    handleStartStudy({ mode: 'study', domain, questionCount: 20, focusWeakAreas: true })
  }

  const handleCreateGoal = (goal: any) => {
    // In a real app, this would save to the database
    console.log('Creating goal:', goal)
  }

  // Mobile navigation
  const NavButton = ({ 
    state, 
    icon: Icon, 
    label, 
    active 
  }: { 
    state: AppState
    icon: any
    label: string
    active: boolean 
  }) => (
    <button
      onClick={() => setCurrentState(state)}
      className={`flex flex-col items-center space-y-1 px-3 py-2 rounded-lg transition-colors ${
        active
          ? 'bg-primary/10 text-primary'
          : 'text-muted-foreground hover:text-foreground hover:bg-accent'
      }`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-xs font-medium">{label}</span>
    </button>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Theme Toggle */}
      <div className="lg:hidden fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Mobile Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-2 z-50">
        <div className="flex justify-around">
          <NavButton
            state="setup"
            icon={AcademicCapIcon}
            label="Practice"
            active={currentState === 'setup'}
          />
          <NavButton
            state="dashboard"
            icon={ChartBarIcon}
            label="Analytics"
            active={currentState === 'dashboard'}
          />
          <NavButton
            state="progress"
            icon={ClockIcon}
            label="Progress"
            active={currentState === 'progress'}
          />
          <NavButton
            state="demo"
            icon={BeakerIcon}
            label="AI Demo"
            active={currentState === 'demo'}
          />
        </div>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden lg:block fixed top-0 left-0 right-0 bg-card border-b border-border z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <h1 className="text-xl font-bold text-foreground">
                CompTIA Security+ Practice
              </h1>
              <nav className="flex space-x-6">
                <button
                  onClick={() => setCurrentState('setup')}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    currentState === 'setup'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Practice
                </button>
                <button
                  onClick={() => setCurrentState('dashboard')}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    currentState === 'dashboard'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Analytics
                </button>
                <button
                  onClick={() => setCurrentState('progress')}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    currentState === 'progress'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Progress
                </button>
                <button
                  onClick={() => setCurrentState('demo')}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    currentState === 'demo'
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  AI Demo
                </button>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`${currentState === 'exam' ? '' : 'pt-16 lg:pt-16'} pb-16 lg:pb-0`}>
        {currentState === 'setup' && (
          <ExamSetup
            onStartExam={handleStartExam}
            onStartStudy={handleStartStudy}
          />
        )}

        {currentState === 'exam' && currentSession && (
          <ExamInterface
            session={currentSession}
            onAnswerChange={handleAnswerChange}
            onSubmit={handleSubmitExam}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onQuestionSelect={handleQuestionSelect}
          />
        )}

        {currentState === 'results' && currentSession && (
          <ExamResults
            session={currentSession}
            questions={currentSession.questions}
            userAnswers={userAnswers}
            onRestart={handleRestartExam}
            onReviewQuestion={(questionId) => console.log('Review question:', questionId)}
          />
        )}

        {currentState === 'dashboard' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <PerformanceDashboard
              stats={mockStats}
              onDomainFocus={handleDomainFocus}
            />
          </div>
        )}

        {currentState === 'progress' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <StudyProgress
              sessions={mockSessions}
              goals={mockGoals}
              onCreateGoal={handleCreateGoal}
            />
          </div>
        )}

        {currentState === 'demo' && (
          <DynamicGenerationDemo />
        )}
      </div>

      {/* API Status Notice */}
      <div className="fixed top-4 left-4 bg-green-100 dark:bg-green-900 border border-green-300 dark:border-green-700 text-green-800 dark:text-green-200 px-4 py-2 rounded-lg text-sm z-40 hidden lg:block">
        🤖 AI Generation Ready - Try the AI Demo tab!
      </div>
    </div>
  )
}
