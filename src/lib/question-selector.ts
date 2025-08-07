import type { Domain, Difficulty } from '@prisma/client'
import type { Question, UserProgress } from './types'
import { FSRSScheduler, type FSRSCard } from './fsrs'
import { EXAM_DOMAINS } from './constants'

export interface SelectionCriteria {
  domain?: Domain
  difficulty?: Difficulty
  maxQuestions: number
  mode: 'study' | 'exam' | 'review'
  excludeRecent?: boolean
  focusWeakAreas?: boolean
}

export class QuestionSelector {
  private fsrs = new FSRSScheduler()

  selectQuestions(
    questions: Question[],
    userProgress: UserProgress[],
    criteria: SelectionCriteria
  ): Question[] {
    let filteredQuestions = [...questions]

    // Filter by domain if specified
    if (criteria.domain) {
      filteredQuestions = filteredQuestions.filter(q => q.domain === criteria.domain)
    }

    // Filter by difficulty if specified
    if (criteria.difficulty) {
      filteredQuestions = filteredQuestions.filter(q => q.difficulty === criteria.difficulty)
    }

    // Convert user progress to FSRS cards
    const progressMap = new Map<string, UserProgress>()
    userProgress.forEach(progress => {
      progressMap.set(progress.questionId, progress)
    })

    const questionCards = filteredQuestions.map(question => {
      const progress = progressMap.get(question.id)
      const fsrsCard: FSRSCard = progress ? {
        stability: progress.stability,
        difficulty: 5, // Default difficulty
        retrievability: progress.retrievability,
        lastReviewed: progress.lastReviewed,
        nextReview: progress.nextReview,
        reviewCount: progress.reviewCount,
        correctCount: progress.correctCount
      } : this.fsrs.createNewCard()

      return { question, fsrsCard, progress }
    })

    let selectedCards: typeof questionCards = []

    switch (criteria.mode) {
      case 'study':
        selectedCards = this.selectForStudy(questionCards, criteria)
        break
      case 'exam':
        selectedCards = this.selectForExam(questionCards, criteria)
        break
      case 'review':
        selectedCards = this.selectForReview(questionCards, criteria)
        break
    }

    return selectedCards.slice(0, criteria.maxQuestions).map(item => item.question)
  }

  private selectForStudy(
    questionCards: Array<{ question: Question; fsrsCard: FSRSCard; progress?: UserProgress }>,
    criteria: SelectionCriteria
  ) {
    if (criteria.focusWeakAreas) {
      // Prioritize questions with low accuracy or due for review
      return questionCards.sort((a, b) => {
        const aAccuracy = a.fsrsCard.reviewCount > 0 ? 
          a.fsrsCard.correctCount / a.fsrsCard.reviewCount : 0.5
        const bAccuracy = b.fsrsCard.reviewCount > 0 ? 
          b.fsrsCard.correctCount / b.fsrsCard.reviewCount : 0.5
        
        // Lower accuracy first
        const accuracyDiff = aAccuracy - bAccuracy
        if (Math.abs(accuracyDiff) > 0.1) return accuracyDiff
        
        // Then by due date
        return a.fsrsCard.nextReview.getTime() - b.fsrsCard.nextReview.getTime()
      })
    }

    // Standard study mode: mix of due cards and new cards
    const dueCards = questionCards.filter(item => 
      item.fsrsCard.nextReview <= new Date()
    )
    const newCards = questionCards.filter(item => 
      item.fsrsCard.reviewCount === 0
    )

    // Balance due and new cards
    const maxDue = Math.ceil(criteria.maxQuestions * 0.7)
    const maxNew = criteria.maxQuestions - maxDue

    const selectedDue = dueCards.slice(0, maxDue)
    const selectedNew = newCards.slice(0, maxNew)

    return [...selectedDue, ...selectedNew].sort(() => Math.random() - 0.5)
  }

  private selectForExam(
    questionCards: Array<{ question: Question; fsrsCard: FSRSCard; progress?: UserProgress }>,
    criteria: SelectionCriteria
  ) {
    // For exam mode, distribute questions according to domain weights
    const domainGroups = new Map<Domain, typeof questionCards>()
    
    questionCards.forEach(item => {
      const domain = item.question.domain
      if (!domainGroups.has(domain)) {
        domainGroups.set(domain, [])
      }
      domainGroups.get(domain)!.push(item)
    })

    const selectedCards: typeof questionCards = []
    const totalQuestions = criteria.maxQuestions

    // Calculate questions per domain based on weights
    Object.entries(EXAM_DOMAINS).forEach(([domain, config]) => {
      const domainKey = domain as Domain
      const cards = domainGroups.get(domainKey) || []
      const targetCount = Math.round((config.weight / 100) * totalQuestions)
      
      // Randomly select from available cards in this domain
      const shuffled = [...cards].sort(() => Math.random() - 0.5)
      selectedCards.push(...shuffled.slice(0, Math.min(targetCount, cards.length)))
    })

    // Fill remaining slots with random questions if needed
    const remaining = totalQuestions - selectedCards.length
    if (remaining > 0) {
      const unusedCards = questionCards.filter(item => 
        !selectedCards.some(selected => selected.question.id === item.question.id)
      )
      const shuffled = [...unusedCards].sort(() => Math.random() - 0.5)
      selectedCards.push(...shuffled.slice(0, remaining))
    }

    return selectedCards.sort(() => Math.random() - 0.5)
  }

  private selectForReview(
    questionCards: Array<{ question: Question; fsrsCard: FSRSCard; progress?: UserProgress }>,
    criteria: SelectionCriteria
  ) {
    // For review mode, focus on cards due for review and weak areas
    const now = new Date()
    
    return questionCards
      .filter(item => item.fsrsCard.reviewCount > 0) // Only previously reviewed cards
      .sort((a, b) => {
        // Prioritize by due date, then by accuracy
        const dueDiff = a.fsrsCard.nextReview.getTime() - b.fsrsCard.nextReview.getTime()
        if (Math.abs(dueDiff) > 86400000) return dueDiff // More than 1 day difference
        
        const aAccuracy = a.fsrsCard.correctCount / a.fsrsCard.reviewCount
        const bAccuracy = b.fsrsCard.correctCount / b.fsrsCard.reviewCount
        return aAccuracy - bAccuracy // Lower accuracy first
      })
  }

  analyzeWeakAreas(userProgress: UserProgress[]): Array<{ domain: Domain; accuracy: number; count: number }> {
    const domainStats = new Map<Domain, { correct: number; total: number }>()
    
    userProgress.forEach(progress => {
      if (progress.reviewCount === 0) return
      
      if (!domainStats.has(progress.domain)) {
        domainStats.set(progress.domain, { correct: 0, total: 0 })
      }
      
      const stats = domainStats.get(progress.domain)!
      stats.correct += progress.correctCount
      stats.total += progress.reviewCount
    })

    return Array.from(domainStats.entries())
      .map(([domain, stats]) => ({
        domain,
        accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
        count: stats.total
      }))
      .filter(stat => stat.count > 0)
      .sort((a, b) => a.accuracy - b.accuracy) // Weakest first
  }

  generateStudyPlan(
    questions: Question[],
    userProgress: UserProgress[],
    targetDate: Date,
    hoursPerDay: number
  ): Array<{
    date: Date
    domain: Domain
    questionCount: number
    estimatedTime: number
  }> {
    const weakAreas = this.analyzeWeakAreas(userProgress)
    const daysUntilTarget = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    const totalStudyHours = daysUntilTarget * hoursPerDay
    
    const plan: Array<{
      date: Date
      domain: Domain
      questionCount: number
      estimatedTime: number
    }> = []

    // Allocate more time to weak areas
    let remainingHours = totalStudyHours
    const minutesPerQuestion = 3 // Average time per question
    
    weakAreas.forEach((area, index) => {
      if (remainingHours <= 0) return
      
      // Allocate more time to weaker areas
      const priorityMultiplier = weakAreas.length - index
      const timeAllocation = Math.min(remainingHours * 0.3, priorityMultiplier * 2)
      const questionsToStudy = Math.floor((timeAllocation * 60) / minutesPerQuestion)
      
      if (questionsToStudy > 0) {
        plan.push({
          date: new Date(Date.now() + index * 24 * 60 * 60 * 1000),
          domain: area.domain,
          questionCount: questionsToStudy,
          estimatedTime: timeAllocation
        })
        
        remainingHours -= timeAllocation
      }
    })

    return plan
  }
}