'use client'

import { useState } from 'react'
import { CalendarIcon, ClockIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import type { Domain } from '@prisma/client'
import { EXAM_DOMAINS } from '@/lib/constants'

interface StudySession {
  id: string
  date: Date
  domain?: Domain
  questionsAnswered: number
  correctAnswers: number
  timeSpent: number // minutes
  mode: 'study' | 'exam'
}

interface StudyGoal {
  id: string
  title: string
  description: string
  target: number
  current: number
  unit: string
  deadline: Date
  completed: boolean
}

interface StudyProgressProps {
  sessions: StudySession[]
  goals: StudyGoal[]
  onCreateGoal: (goal: Omit<StudyGoal, 'id' | 'current' | 'completed'>) => void
}

export default function StudyProgress({ sessions, goals, onCreateGoal }: StudyProgressProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'week' | 'month'>('week')
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    target: 0,
    unit: 'questions',
    deadline: ''
  })

  // Calculate current week/month progress
  const getTimeframeData = () => {
    const now = new Date()
    const cutoffDate = new Date()
    
    if (selectedTimeframe === 'week') {
      cutoffDate.setDate(now.getDate() - 7)
    } else {
      cutoffDate.setMonth(now.getMonth() - 1)
    }

    const recentSessions = sessions.filter(session => session.date >= cutoffDate)
    
    const totalQuestions = recentSessions.reduce((sum, session) => sum + session.questionsAnswered, 0)
    const totalCorrect = recentSessions.reduce((sum, session) => sum + session.correctAnswers, 0)
    const totalTime = recentSessions.reduce((sum, session) => sum + session.timeSpent, 0)
    const accuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0
    
    return {
      sessions: recentSessions,
      totalQuestions,
      totalCorrect,
      totalTime,
      accuracy
    }
  }

  const timeframeData = getTimeframeData()

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  const getGoalProgress = (goal: StudyGoal) => {
    return Math.min((goal.current / goal.target) * 100, 100)
  }

  const getDaysUntilDeadline = (deadline: Date) => {
    const today = new Date()
    const timeDiff = deadline.getTime() - today.getTime()
    return Math.ceil(timeDiff / (1000 * 3600 * 24))
  }

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault()
    if (goalForm.title && goalForm.target > 0 && goalForm.deadline) {
      onCreateGoal({
        title: goalForm.title,
        description: goalForm.description,
        target: goalForm.target,
        unit: goalForm.unit,
        deadline: new Date(goalForm.deadline)
      })
      setGoalForm({ title: '', description: '', target: 0, unit: 'questions', deadline: '' })
      setShowGoalForm(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Time Frame Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Study Progress</h2>
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setSelectedTimeframe('week')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedTimeframe === 'week'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setSelectedTimeframe('month')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              selectedTimeframe === 'month'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            This Month
          </button>
        </div>
      </div>

      {/* Progress Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-2xl font-bold text-gray-900">{timeframeData.totalQuestions}</div>
          <div className="text-sm text-gray-600">Questions Answered</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-2xl font-bold text-green-600">{timeframeData.accuracy.toFixed(1)}%</div>
          <div className="text-sm text-gray-600">Accuracy</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-2xl font-bold text-blue-600">{formatDuration(timeframeData.totalTime)}</div>
          <div className="text-sm text-gray-600">Time Studied</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-2xl font-bold text-purple-600">{timeframeData.sessions.length}</div>
          <div className="text-sm text-gray-600">Study Sessions</div>
        </div>
      </div>

      {/* Study Goals */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Study Goals</h3>
          <button
            onClick={() => setShowGoalForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Add Goal
          </button>
        </div>

        {goals.length > 0 ? (
          <div className="space-y-4">
            {goals.map((goal) => {
              const progress = getGoalProgress(goal)
              const daysLeft = getDaysUntilDeadline(goal.deadline)
              
              return (
                <div key={goal.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-medium text-gray-900">{goal.title}</h4>
                      {goal.description && (
                        <p className="text-sm text-gray-600">{goal.description}</p>
                      )}
                    </div>
                    {goal.completed && (
                      <CheckCircleIcon className="h-6 w-6 text-green-500" />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>
                      {goal.current} / {goal.target} {goal.unit}
                    </span>
                    <span className={`font-medium ${daysLeft < 0 ? 'text-red-600' : daysLeft <= 3 ? 'text-yellow-600' : 'text-gray-600'}`}>
                      {daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` : `${daysLeft} days left`}
                    </span>
                  </div>
                  
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        goal.completed ? 'bg-green-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="mb-4">📊</div>
            <p>No study goals set yet.</p>
            <p className="text-sm">Create goals to track your progress!</p>
          </div>
        )}
      </div>

      {/* Recent Sessions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Study Sessions</h3>
        
        {timeframeData.sessions.length > 0 ? (
          <div className="space-y-3">
            {timeframeData.sessions
              .sort((a, b) => b.date.getTime() - a.date.getTime())
              .slice(0, 10)
              .map((session) => (
                <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-full ${
                      session.mode === 'exam' ? 'bg-red-100' : 'bg-blue-100'
                    }`}>
                      <CalendarIcon className={`h-4 w-4 ${
                        session.mode === 'exam' ? 'text-red-600' : 'text-blue-600'
                      }`} />
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {session.mode === 'exam' ? 'Practice Exam' : 'Study Session'}
                        {session.domain && ` - ${EXAM_DOMAINS[session.domain].name}`}
                      </div>
                      <div className="text-sm text-gray-600">
                        {formatDate(session.date)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="text-center">
                      <div className="font-medium text-gray-900">
                        {session.correctAnswers}/{session.questionsAnswered}
                      </div>
                      <div className="text-gray-600">Correct</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium text-gray-900">
                        {((session.correctAnswers / session.questionsAnswered) * 100).toFixed(0)}%
                      </div>
                      <div className="text-gray-600">Accuracy</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium text-gray-900 flex items-center">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        {formatDuration(session.timeSpent)}
                      </div>
                      <div className="text-gray-600">Duration</div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="mb-4">📚</div>
            <p>No study sessions in the selected timeframe.</p>
            <p className="text-sm">Start studying to see your progress here!</p>
          </div>
        )}
      </div>

      {/* Goal Creation Modal */}
      {showGoalForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Study Goal</h3>
            
            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Complete 100 practice questions"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={goalForm.description}
                  onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                  placeholder="Additional details about your goal"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Target
                  </label>
                  <input
                    type="number"
                    value={goalForm.target || ''}
                    onChange={(e) => setGoalForm({ ...goalForm, target: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    min="1"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={goalForm.unit}
                    onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="questions">Questions</option>
                    <option value="hours">Hours</option>
                    <option value="sessions">Sessions</option>
                    <option value="exams">Practice Exams</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Deadline
                </label>
                <input
                  type="date"
                  value={goalForm.deadline}
                  onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
              
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}