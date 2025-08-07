import { addDays, differenceInDays } from 'date-fns'
import { FSRS_CONFIG } from './constants'

export interface FSRSCard {
  stability: number
  difficulty: number
  retrievability: number
  lastReviewed: Date
  nextReview: Date
  reviewCount: number
  correctCount: number
}

export interface ReviewResult {
  rating: 1 | 2 | 3 | 4 // 1=again, 2=hard, 3=good, 4=easy
  responseTime?: number
}

export class FSRSScheduler {
  private config = FSRS_CONFIG

  calculateRetrievability(card: FSRSCard, now: Date = new Date()): number {
    const daysSinceReview = differenceInDays(now, card.lastReviewed)
    if (daysSinceReview <= 0) return card.retrievability

    const decay = Math.pow(0.9, daysSinceReview / card.stability)
    return Math.max(0, Math.min(1, card.retrievability * decay))
  }

  updateCard(card: FSRSCard, result: ReviewResult, now: Date = new Date()): FSRSCard {
    const currentRetrievability = this.calculateRetrievability(card, now)
    
    let newStability: number
    let newDifficulty: number
    let newRetrievability: number

    switch (result.rating) {
      case 1: // Again - failed recall
        newStability = Math.max(1, card.stability * 0.8)
        newDifficulty = Math.min(10, card.difficulty + 1)
        newRetrievability = 0.3
        break

      case 2: // Hard - difficult recall
        newStability = card.stability * 0.9
        newDifficulty = Math.min(10, card.difficulty + 0.5)
        newRetrievability = 0.6
        break

      case 3: // Good - successful recall
        newStability = card.stability * (1 + 0.15 * currentRetrievability)
        newDifficulty = Math.max(1, card.difficulty - 0.1)
        newRetrievability = 0.9
        break

      case 4: // Easy - effortless recall
        newStability = card.stability * (1 + 0.3 * currentRetrievability)
        newDifficulty = Math.max(1, card.difficulty - 0.2)
        newRetrievability = 0.95
        break

      default:
        throw new Error(`Invalid rating: ${result.rating}`)
    }

    const interval = this.calculateInterval(newStability, newRetrievability)
    const nextReview = addDays(now, interval)

    return {
      stability: newStability,
      difficulty: newDifficulty,
      retrievability: newRetrievability,
      lastReviewed: now,
      nextReview,
      reviewCount: card.reviewCount + 1,
      correctCount: card.correctCount + (result.rating >= 3 ? 1 : 0)
    }
  }

  private calculateInterval(stability: number, retrievability: number): number {
    // Calculate interval based on stability and desired retrievability
    const targetRetrievability = 0.9
    const interval = Math.round(stability * Math.log(targetRetrievability) / Math.log(retrievability))
    
    return Math.max(
      this.config.MIN_INTERVAL_DAYS,
      Math.min(this.config.MAX_INTERVAL_DAYS, interval)
    )
  }

  createNewCard(): FSRSCard {
    return {
      stability: this.config.INITIAL_STABILITY,
      difficulty: 5, // Medium difficulty
      retrievability: this.config.INITIAL_RETRIEVABILITY,
      lastReviewed: new Date(),
      nextReview: addDays(new Date(), 1), // Review tomorrow for new cards
      reviewCount: 0,
      correctCount: 0
    }
  }

  getDueCards(cards: FSRSCard[], now: Date = new Date()): FSRSCard[] {
    return cards.filter(card => card.nextReview <= now)
  }

  getStudyCards(cards: FSRSCard[], maxCards: number = 20, now: Date = new Date()): FSRSCard[] {
    const dueCards = this.getDueCards(cards, now)
    const newCards = cards.filter(card => card.reviewCount === 0)
    
    // Prioritize due cards, then add new cards if space allows
    let studyCards = [...dueCards]
    
    if (studyCards.length < maxCards) {
      const remainingSlots = maxCards - studyCards.length
      studyCards.push(...newCards.slice(0, remainingSlots))
    }

    // Sort by priority: due cards by retrievability (lowest first), new cards randomly
    return studyCards.sort((a, b) => {
      if (a.reviewCount === 0 && b.reviewCount === 0) {
        return Math.random() - 0.5 // Random for new cards
      }
      if (a.reviewCount === 0) return 1 // New cards after due cards
      if (b.reviewCount === 0) return -1
      
      // For due cards, prioritize by lowest retrievability
      const aRetrievability = this.calculateRetrievability(a, now)
      const bRetrievability = this.calculateRetrievability(b, now)
      return aRetrievability - bRetrievability
    })
  }

  calculateRetention(cards: FSRSCard[]): number {
    const reviewedCards = cards.filter(card => card.reviewCount > 0)
    if (reviewedCards.length === 0) return 0
    
    const totalCorrect = reviewedCards.reduce((sum, card) => sum + card.correctCount, 0)
    const totalReviews = reviewedCards.reduce((sum, card) => sum + card.reviewCount, 0)
    
    return totalReviews > 0 ? totalCorrect / totalReviews : 0
  }

  getWeakCards(cards: FSRSCard[], threshold: number = 0.7): FSRSCard[] {
    return cards.filter(card => {
      if (card.reviewCount === 0) return false
      const accuracy = card.correctCount / card.reviewCount
      return accuracy < threshold
    })
  }

  predictStudyTime(cards: FSRSCard[], targetAccuracy: number = 0.85): number {
    const weakCards = this.getWeakCards(cards, targetAccuracy)
    const averageTimePerCard = 90 // seconds
    return weakCards.length * averageTimePerCard
  }
}