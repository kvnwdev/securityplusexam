'use client'

import { useState } from 'react'
import { Domain } from '@prisma/client'
import { EXAM_DOMAINS, EXAM_CONFIG } from '@/lib/constants'
import { api } from '@/trpc/react'

interface ExamSetupProps {
  onStartExam: (config: ExamConfig) => void
  onStartStudy: (config: StudyConfig) => void
}

interface ExamConfig {
  mode: 'exam'
  questionCount: number
  timeLimit: number
  domains: Domain[]
  questions?: any[]
  metadata?: any
}

interface StudyConfig {
  mode: 'study'
  domain?: Domain
  questionCount: number
  focusWeakAreas: boolean
  questions?: any[]
  metadata?: any
}

export default function ExamSetup({ onStartExam, onStartStudy }: ExamSetupProps) {
  const [selectedMode, setSelectedMode] = useState<'exam' | 'study'>('study')
  const [examQuestionCount, setExamQuestionCount] = useState(EXAM_CONFIG.MAX_QUESTIONS)
  const [studyQuestionCount, setStudyQuestionCount] = useState(20)
  const [studyDomain, setStudyDomain] = useState<Domain | undefined>(undefined)
  const [focusWeakAreas, setFocusWeakAreas] = useState(true)
  const [selectedDomains, setSelectedDomains] = useState<Domain[]>(
    Object.keys(EXAM_DOMAINS) as Domain[]
  )
  const [isGenerating, setIsGenerating] = useState(false)

  // Dynamic exam generation mutations
  const generateFullExam = api.dynamicExams.generateFullExam.useMutation()
  const generateQuickPractice = api.dynamicExams.generateQuickPractice.useMutation()
  const generateTargetedPractice = api.dynamicExams.generateTargetedPractice.useMutation()

  const handleDomainToggle = (domain: Domain) => {
    setSelectedDomains(prev =>
      prev.includes(domain)
        ? prev.filter(d => d !== domain)
        : [...prev, domain]
    )
  }

  const handleStartExam = async () => {
    if (isGenerating) return
    
    setIsGenerating(true)
    try {
      const result = await generateFullExam.mutateAsync({
        domains: selectedDomains,
        difficulty: 'INTERMEDIATE',
        includePerformanceQuestions: true
      })

      if (result.success) {
        onStartExam({
          mode: 'exam',
          questionCount: examQuestionCount,
          timeLimit: EXAM_CONFIG.TIME_LIMIT_MINUTES * 60,
          domains: selectedDomains,
          questions: result.questions,
          metadata: result.metadata
        })
      }
    } catch (error) {
      console.error('Failed to generate exam:', error)
      alert('Failed to generate exam questions. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleStartStudy = async () => {
    if (isGenerating) return
    
    setIsGenerating(true)
    try {
      let result
      
      if (focusWeakAreas && studyDomain) {
        // Generate targeted practice for specific domain
        result = await generateTargetedPractice.mutateAsync({
          weakDomains: [studyDomain],
          questionCount: studyQuestionCount,
          difficulty: 'INTERMEDIATE'
        })
      } else {
        // Generate quick practice
        result = await generateQuickPractice.mutateAsync({
          domain: studyDomain,
          questionCount: studyQuestionCount,
          difficulty: 'INTERMEDIATE'
        })
      }

      if (result.success) {
        onStartStudy({
          mode: 'study',
          domain: studyDomain,
          questionCount: studyQuestionCount,
          focusWeakAreas,
          questions: result.questions,
          metadata: result.metadata
        })
      }
    } catch (error) {
      console.error('Failed to generate study session:', error)
      alert('Failed to generate study questions. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            CompTIA Security+ SY0-701 Practice
          </h1>
          <p className="mt-2 text-muted-foreground">
            Choose your study mode and customize your practice session
          </p>
        </div>

        {/* Mode Selection */}
        <div className="bg-card rounded-lg shadow-sm border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Select Mode</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setSelectedMode('study')}
              className={`p-6 rounded-lg border-2 transition-colors text-left ${
                selectedMode === 'study'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-border/60'
              }`}
            >
              <h3 className="text-lg font-semibold text-foreground mb-2">Study Mode</h3>
              <p className="text-muted-foreground mb-3">
                Practice with immediate feedback, explanations, and flexible navigation.
                Perfect for learning and reviewing concepts.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Immediate feedback after each question</li>
                <li>• Detailed explanations for answers</li>
                <li>• Navigate freely between questions</li>
                <li>• Focus on specific domains or weak areas</li>
              </ul>
            </button>

            <button
              onClick={() => setSelectedMode('exam')}
              className={`p-6 rounded-lg border-2 transition-colors text-left ${
                selectedMode === 'exam'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-border/60'
              }`}
            >
              <h3 className="text-lg font-semibold text-foreground mb-2">Exam Mode</h3>
              <p className="text-muted-foreground mb-3">
                Simulate the actual exam experience with time pressure and realistic conditions.
                Get detailed results and performance analysis.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Timed sessions (90 minutes)</li>
                <li>• Results only after completion</li>
                <li>• Questions distributed by domain weight</li>
                <li>• Performance analytics and scoring</li>
              </ul>
            </button>
          </div>
        </div>

        {/* Configuration */}
        <div className="bg-card rounded-lg shadow-sm border border-border p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            {selectedMode === 'exam' ? 'Exam Configuration' : 'Study Configuration'}
          </h2>

          {selectedMode === 'exam' ? (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Number of Questions
                </label>
                <select
                  value={examQuestionCount}
                  onChange={(e) => setExamQuestionCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:ring-primary focus:border-primary bg-background text-foreground"
                >
                  <option value={30}>30 Questions (Practice)</option>
                  <option value={60}>60 Questions (Extended Practice)</option>
                  <option value={90}>90 Questions (Full Exam)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-3">
                  Domains to Include
                </label>
                <div className="space-y-3">
                  {Object.entries(EXAM_DOMAINS).map(([key, domain]) => (
                    <label key={key} className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={selectedDomains.includes(key as Domain)}
                        onChange={() => handleDomainToggle(key as Domain)}
                        className="h-4 w-4 text-primary border-border rounded focus:ring-primary"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-foreground">
                          {domain.name} ({domain.weight}%)
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {domain.description}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={handleStartExam}
                  disabled={selectedDomains.length === 0 || isGenerating}
                  className="w-full px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:bg-muted disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Generating Questions...
                    </>
                  ) : (
                    `Start Exam (${EXAM_CONFIG.TIME_LIMIT_MINUTES} minutes)`
                  )}
                </button>
                {isGenerating && (
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    🤖 AI is generating fresh questions for you. This may take 30-60 seconds.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Number of Questions
                </label>
                <select
                  value={studyQuestionCount}
                  onChange={(e) => setStudyQuestionCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:ring-primary focus:border-primary bg-background text-foreground"
                >
                  <option value={10}>10 Questions</option>
                  <option value={20}>20 Questions</option>
                  <option value={50}>50 Questions</option>
                  <option value={100}>100 Questions</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Focus Domain (Optional)
                </label>
                <select
                  value={studyDomain || ''}
                  onChange={(e) => setStudyDomain(e.target.value as Domain || undefined)}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:ring-primary focus:border-primary bg-background text-foreground"
                >
                  <option value="">All Domains</option>
                  {Object.entries(EXAM_DOMAINS).map(([key, domain]) => (
                    <option key={key} value={key}>
                      {domain.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={focusWeakAreas}
                    onChange={(e) => setFocusWeakAreas(e.target.checked)}
                    className="h-4 w-4 text-primary border-border rounded focus:ring-primary"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      Focus on weak areas
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Prioritize questions from topics where you've struggled
                    </div>
                  </div>
                </label>
              </div>

              <div className="pt-4">
                <button
                  onClick={handleStartStudy}
                  disabled={isGenerating}
                  className="w-full px-6 py-3 bg-success text-success-foreground rounded-lg hover:bg-success/90 disabled:bg-muted disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Generating Questions...
                    </>
                  ) : (
                    'Start Study Session'
                  )}
                </button>
                {isGenerating && (
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    🤖 AI is creating personalized study questions for you...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="mt-6 bg-card rounded-lg shadow-sm border border-border p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Exam Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-primary dark:text-blue-400">90</div>
              <div className="text-sm text-muted-foreground">Max Questions</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary dark:text-blue-400">90</div>
              <div className="text-sm text-muted-foreground">Minutes</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary dark:text-blue-400">750</div>
              <div className="text-sm text-muted-foreground">Passing Score</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}