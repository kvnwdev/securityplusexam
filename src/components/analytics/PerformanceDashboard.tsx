'use client'

import { useState, useMemo } from 'react'
import { ChartBarIcon, ArrowTrendingUpIcon, ArrowTrendingDownIcon, AcademicCapIcon } from '@heroicons/react/24/outline'
import type { Domain } from '@prisma/client'
import { EXAM_DOMAINS } from '@/lib/constants'

interface UserStats {
  totalAnswered: number
  totalCorrect: number
  accuracy: number
  domainStats: DomainStats[]
  weeklyProgress: WeeklyProgress[]
  studyStreak: number
  timeSpent: number // in minutes
}

interface DomainStats {
  domain: Domain
  questionsAnswered: number
  correctAnswers: number
  accuracy: number
  averageTime: number
  trend: 'improving' | 'declining' | 'stable'
}

interface WeeklyProgress {
  week: string
  questionsAnswered: number
  accuracy: number
}

interface PerformanceDashboardProps {
  stats: UserStats
  onDomainFocus: (domain: Domain) => void
}

export default function PerformanceDashboard({ stats, onDomainFocus }: PerformanceDashboardProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'week' | 'month' | 'all'>('week')

  const overallGrade = useMemo(() => {
    if (stats.accuracy >= 85) return { grade: 'A', color: 'text-green-600', bgColor: 'bg-green-100' }
    if (stats.accuracy >= 75) return { grade: 'B', color: 'text-blue-600', bgColor: 'bg-blue-100' }
    if (stats.accuracy >= 65) return { grade: 'C', color: 'text-yellow-600', bgColor: 'bg-yellow-100' }
    if (stats.accuracy >= 55) return { grade: 'D', color: 'text-orange-600', bgColor: 'bg-orange-100' }
    return { grade: 'F', color: 'text-red-600', bgColor: 'bg-red-100' }
  }, [stats.accuracy])

  const weakestDomains = useMemo(() => {
    return [...stats.domainStats]
      .filter(domain => domain.questionsAnswered >= 5) // Only domains with enough data
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3)
  }, [stats.domainStats])

  const strongestDomains = useMemo(() => {
    return [...stats.domainStats]
      .filter(domain => domain.questionsAnswered >= 5)
      .sort((a, b) => b.accuracy - a.accuracy)
      .slice(0, 3)
  }, [stats.domainStats])

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 75) return 'text-green-600'
    if (accuracy >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getProgressBarColor = (accuracy: number) => {
    if (accuracy >= 75) return 'bg-green-500'
    if (accuracy >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />
      case 'declining':
        return <ArrowTrendingDownIcon className="h-4 w-4 text-red-500" />
      default:
        return <div className="h-4 w-4 bg-gray-400 rounded-full" />
    }
  }

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overall Accuracy</p>
              <p className={`text-2xl font-bold ${overallGrade.color}`}>
                {stats.accuracy.toFixed(1)}%
              </p>
            </div>
            <div className={`p-3 rounded-full ${overallGrade.bgColor}`}>
              <span className={`text-xl font-bold ${overallGrade.color}`}>
                {overallGrade.grade}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Questions Answered</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAnswered}</p>
            </div>
            <div className="p-3 rounded-full bg-blue-100">
              <ChartBarIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Study Streak</p>
              <p className="text-2xl font-bold text-gray-900">{stats.studyStreak} days</p>
            </div>
            <div className="p-3 rounded-full bg-green-100">
              <AcademicCapIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Time Studied</p>
              <p className="text-2xl font-bold text-gray-900">{formatTime(stats.timeSpent)}</p>
            </div>
            <div className="p-3 rounded-full bg-purple-100">
              <span className="text-purple-600 font-bold">⏰</span>
            </div>
          </div>
        </div>
      </div>

      {/* Domain Performance */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance by Domain</h2>
        <div className="space-y-4">
          {stats.domainStats.map((domain) => {
            const domainInfo = EXAM_DOMAINS[domain.domain]
            return (
              <div key={domain.domain} className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-gray-700">
                      {domainInfo.name}
                    </span>
                    {getTrendIcon(domain.trend)}
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-600">
                      {domain.correctAnswers}/{domain.questionsAnswered}
                    </span>
                    <span className={`text-sm font-medium ${getAccuracyColor(domain.accuracy)}`}>
                      {domain.accuracy.toFixed(1)}%
                    </span>
                    <button
                      onClick={() => onDomainFocus(domain.domain)}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Focus
                    </button>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${getProgressBarColor(domain.accuracy)}`}
                    style={{ width: `${Math.min(domain.accuracy, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Exam Weight: {domainInfo.weight}%</span>
                  <span>Avg Time: {domain.averageTime}s</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weakest Areas */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Areas for Improvement</h3>
          {weakestDomains.length > 0 ? (
            <div className="space-y-3">
              {weakestDomains.map((domain, index) => {
                const domainInfo = EXAM_DOMAINS[domain.domain]
                return (
                  <div key={domain.domain} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <div className="font-medium text-red-900">
                        #{index + 1} {domainInfo.name}
                      </div>
                      <div className="text-sm text-red-700">
                        {domain.accuracy.toFixed(1)}% accuracy • {domain.questionsAnswered} questions
                      </div>
                    </div>
                    <button
                      onClick={() => onDomainFocus(domain.domain)}
                      className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                    >
                      Study
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              Not enough data yet. Answer more questions to see insights.
            </p>
          )}
        </div>

        {/* Strongest Areas */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Strong Areas</h3>
          {strongestDomains.length > 0 ? (
            <div className="space-y-3">
              {strongestDomains.map((domain, index) => {
                const domainInfo = EXAM_DOMAINS[domain.domain]
                return (
                  <div key={domain.domain} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div>
                      <div className="font-medium text-green-900">
                        #{index + 1} {domainInfo.name}
                      </div>
                      <div className="text-sm text-green-700">
                        {domain.accuracy.toFixed(1)}% accuracy • {domain.questionsAnswered} questions
                      </div>
                    </div>
                    <div className="text-green-600 font-medium">
                      ✓ Strong
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              Keep studying to identify your strong areas!
            </p>
          )}
        </div>
      </div>

      {/* Study Recommendations */}
      <div className="bg-blue-50 rounded-lg border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">Study Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">Next Study Session</h4>
            <p className="text-sm text-blue-700">
              Focus on {weakestDomains[0] ? EXAM_DOMAINS[weakestDomains[0].domain].name : 'reviewing weak areas'} 
              for 30-45 minutes
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">Weekly Goal</h4>
            <p className="text-sm text-blue-700">
              Complete 100 questions across all domains to improve readiness
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">Exam Readiness</h4>
            <p className="text-sm text-blue-700">
              {stats.accuracy >= 75 
                ? '✅ Ready for exam attempt' 
                : `📚 ${Math.ceil((75 - stats.accuracy) * 10)} more correct answers needed`}
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-blue-800">Performance Trend</h4>
            <p className="text-sm text-blue-700">
              {stats.weeklyProgress.length >= 2 
                ? stats.weeklyProgress[stats.weeklyProgress.length - 1].accuracy > 
                  stats.weeklyProgress[stats.weeklyProgress.length - 2].accuracy
                  ? '📈 Improving steadily'
                  : '📉 Consider reviewing study methods'
                : '📊 Keep studying to see trends'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}