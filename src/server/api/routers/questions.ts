import { z } from 'zod'
import { createTRPCRouter, publicProcedure } from '@/server/api/trpc'
import { prisma } from '@/lib/prisma'
import { QuestionGenerator } from '@/lib/question-generator'
import { QuestionSelector } from '@/lib/question-selector'
import { Domain, QuestionType, Difficulty } from '@prisma/client'

const questionGenerator = new QuestionGenerator()
const questionSelector = new QuestionSelector()

export const questionsRouter = createTRPCRouter({
  // Get questions for practice session
  getQuestions: publicProcedure
    .input(z.object({
      domain: z.nativeEnum(Domain).optional(),
      difficulty: z.nativeEnum(Difficulty).optional(),
      questionType: z.nativeEnum(QuestionType).optional(),
      limit: z.number().min(1).max(100).default(20),
      mode: z.enum(['study', 'exam', 'review']).default('study'),
      userId: z.string().optional(),
      focusWeakAreas: z.boolean().default(false)
    }))
    .query(async ({ input }) => {
      // Get all questions matching filters
      const questions = await prisma.question.findMany({
        where: {
          ...(input.domain && { domain: input.domain }),
          ...(input.difficulty && { difficulty: input.difficulty }),
          ...(input.questionType && { type: input.questionType })
        },
        orderBy: { createdAt: 'desc' }
      })

      // Get user progress if userId provided
      let userProgress: any[] = []
      if (input.userId) {
        userProgress = await prisma.userProgress.findMany({
          where: { userId: input.userId }
        })
      }

      // Use question selector to pick appropriate questions
      const selectedQuestions = questionSelector.selectQuestions(
        questions.map(q => ({
          id: q.id,
          content: q.content,
          type: q.type,
          domain: q.domain,
          difficulty: q.difficulty,
          weight: q.weight,
          options: q.options ? JSON.parse(q.options) : undefined,
          correctAnswers: JSON.parse(q.correctAnswers),
          explanation: q.explanation,
          tags: q.tags ? JSON.parse(q.tags) : undefined,
          pbqConfig: q.pbqConfig ? JSON.parse(q.pbqConfig) : undefined
        })),
        userProgress,
        {
          domain: input.domain,
          difficulty: input.difficulty,
          maxQuestions: input.limit,
          mode: input.mode,
          focusWeakAreas: input.focusWeakAreas
        }
      )

      return selectedQuestions
    }),

  // Generate new questions using AI
  generateQuestions: publicProcedure
    .input(z.object({
      domain: z.nativeEnum(Domain),
      questionType: z.nativeEnum(QuestionType),
      difficulty: z.nativeEnum(Difficulty),
      count: z.number().min(1).max(10),
      topic: z.string().optional(),
      scenario: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const questions = await questionGenerator.generateQuestions(input)
      
      // Save generated questions to database
      const savedQuestions = await Promise.all(
        questions.map(async (question) => {
          return await prisma.question.create({
            data: {
              id: question.id,
              content: question.content,
              type: question.type,
              domain: question.domain,
              difficulty: question.difficulty,
              weight: question.weight,
              options: question.options ? JSON.stringify(question.options) : null,
              correctAnswers: JSON.stringify(question.correctAnswers),
              explanation: question.explanation,
              tags: question.tags ? JSON.stringify(question.tags) : null,
              pbqConfig: question.pbqConfig ? JSON.stringify(question.pbqConfig) : null
            }
          })
        })
      )

      return savedQuestions.map(q => ({
        id: q.id,
        content: q.content,
        type: q.type,
        domain: q.domain,
        difficulty: q.difficulty,
        weight: q.weight,
        options: q.options ? JSON.parse(q.options) : undefined,
        correctAnswers: JSON.parse(q.correctAnswers),
        explanation: q.explanation,
        tags: q.tags ? JSON.parse(q.tags) : undefined,
        pbqConfig: q.pbqConfig ? JSON.parse(q.pbqConfig) : undefined
      }))
    }),

  // Get question by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const question = await prisma.question.findUnique({
        where: { id: input.id }
      })

      if (!question) return null

      return {
        id: question.id,
        content: question.content,
        type: question.type,
        domain: question.domain,
        difficulty: question.difficulty,
        weight: question.weight,
        options: question.options ? JSON.parse(question.options) : undefined,
        correctAnswers: JSON.parse(question.correctAnswers),
        explanation: question.explanation,
        tags: question.tags ? JSON.parse(question.tags) : undefined,
        pbqConfig: question.pbqConfig ? JSON.parse(question.pbqConfig) : undefined
      }
    }),

  // Submit answer for a question
  submitAnswer: publicProcedure
    .input(z.object({
      userId: z.string(),
      questionId: z.string(),
      sessionId: z.string().optional(),
      answer: z.any(),
      timeSpent: z.number().optional()
    }))
    .mutation(async ({ input }) => {
      // Get the question to check correctness
      const question = await prisma.question.findUnique({
        where: { id: input.questionId }
      })

      if (!question) {
        throw new Error('Question not found')
      }

      const correctAnswers = JSON.parse(question.correctAnswers)
      let isCorrect = false

      // Check answer based on question type
      switch (question.type) {
        case 'MULTIPLE_CHOICE':
          isCorrect = correctAnswers.includes(input.answer)
          break
        case 'MULTIPLE_RESPONSE':
          const userAnswers = Array.isArray(input.answer) ? input.answer : []
          isCorrect = correctAnswers.length === userAnswers.length &&
                     correctAnswers.every((a: string) => userAnswers.includes(a))
          break
        // Add other question type checks as needed
        default:
          isCorrect = false
      }

      // Save user answer
      const userAnswer = await prisma.userAnswer.create({
        data: {
          userId: input.userId,
          questionId: input.questionId,
          sessionId: input.sessionId,
          answer: JSON.stringify(input.answer),
          isCorrect,
          timeSpent: input.timeSpent
        }
      })

      // Update or create user progress for FSRS
      const existingProgress = await prisma.userProgress.findUnique({
        where: {
          userId_questionId: {
            userId: input.userId,
            questionId: input.questionId
          }
        }
      })

      if (existingProgress) {
        // Update existing progress (FSRS calculations would be done here)
        await prisma.userProgress.update({
          where: { id: existingProgress.id },
          data: {
            lastReviewed: new Date(),
            reviewCount: existingProgress.reviewCount + 1,
            correctCount: existingProgress.correctCount + (isCorrect ? 1 : 0)
          }
        })
      } else {
        // Create new progress record
        await prisma.userProgress.create({
          data: {
            userId: input.userId,
            questionId: input.questionId,
            domain: question.domain,
            difficulty: question.difficulty,
            reviewCount: 1,
            correctCount: isCorrect ? 1 : 0
          }
        })
      }

      return {
        isCorrect,
        explanation: question.explanation,
        correctAnswers: JSON.parse(question.correctAnswers)
      }
    }),

  // Get statistics
  getStats: publicProcedure
    .input(z.object({
      userId: z.string().optional()
    }))
    .query(async ({ input }) => {
      const totalQuestions = await prisma.question.count()
      
      let userStats = null
      if (input.userId) {
        const userAnswers = await prisma.userAnswer.findMany({
          where: { userId: input.userId }
        })
        
        const totalAnswered = userAnswers.length
        const totalCorrect = userAnswers.filter(a => a.isCorrect).length
        const accuracy = totalAnswered > 0 ? (totalCorrect / totalAnswered) * 100 : 0

        userStats = {
          totalAnswered,
          totalCorrect,
          accuracy,
          totalQuestions
        }
      }

      return {
        totalQuestions,
        userStats
      }
    })
})