import { z } from 'zod'
import { createTRPCRouter, publicProcedure } from '@/server/api/trpc'
import { DynamicExamGenerator } from '@/lib/dynamic-exam-generator'
import { Domain, Difficulty } from '@prisma/client'

const dynamicExamGenerator = new DynamicExamGenerator()

export const dynamicExamsRouter = createTRPCRouter({
  // Generate a quick practice session
  generateQuickPractice: publicProcedure
    .input(z.object({
      domain: z.nativeEnum(Domain).optional(),
      questionCount: z.number().min(5).max(50).default(10),
      difficulty: z.nativeEnum(Difficulty).default('INTERMEDIATE')
    }))
    .mutation(async ({ input }) => {
      try {
        const questions = await dynamicExamGenerator.generateQuickPractice(
          input.domain,
          input.questionCount,
          input.difficulty
        )
        
        return {
          success: true,
          questions,
          metadata: {
            totalQuestions: questions.length,
            estimatedTime: questions.length * 1.5, // 1.5 minutes per question
            domains: input.domain ? [input.domain] : Object.keys(Domain),
            difficulty: input.difficulty
          }
        }
      } catch (error) {
        console.error('Failed to generate quick practice:', error)
        throw new Error('Failed to generate practice questions. Please try again.')
      }
    }),

  // Generate a full practice exam
  generateFullExam: publicProcedure
    .input(z.object({
      domains: z.array(z.nativeEnum(Domain)).default(Object.values(Domain)),
      difficulty: z.nativeEnum(Difficulty).default('INTERMEDIATE'),
      includePerformanceQuestions: z.boolean().default(true)
    }))
    .mutation(async ({ input }) => {
      try {
        const questions = await dynamicExamGenerator.generateFullExam(
          input.domains,
          input.difficulty
        )
        
        // Count PBQs
        const pbqCount = questions.filter(q => 
          ['DRAG_DROP', 'CLI_SIMULATION', 'NETWORK_DIAGRAM', 'SCENARIO_BASED'].includes(q.type)
        ).length

        return {
          success: true,
          questions,
          metadata: {
            totalQuestions: questions.length,
            estimatedTime: 90, // 90 minutes for full exam
            domains: input.domains,
            difficulty: input.difficulty,
            pbqCount,
            passingScore: 750
          }
        }
      } catch (error) {
        console.error('Failed to generate full exam:', error)
        throw new Error('Failed to generate exam questions. Please try again.')
      }
    }),

  // Generate targeted practice for weak areas
  generateTargetedPractice: publicProcedure
    .input(z.object({
      weakDomains: z.array(z.nativeEnum(Domain)).min(1),
      questionCount: z.number().min(10).max(50).default(20),
      difficulty: z.nativeEnum(Difficulty).default('INTERMEDIATE'),
      focusAreas: z.array(z.string()).optional()
    }))
    .mutation(async ({ input }) => {
      try {
        const questions = await dynamicExamGenerator.generateTargetedPractice(
          input.weakDomains,
          input.questionCount,
          input.difficulty
        )
        
        return {
          success: true,
          questions,
          metadata: {
            totalQuestions: questions.length,
            estimatedTime: questions.length * 2, // 2 minutes per question for targeted practice
            targetDomains: input.weakDomains,
            difficulty: input.difficulty,
            purpose: 'weakness_remediation'
          }
        }
      } catch (error) {
        console.error('Failed to generate targeted practice:', error)
        throw new Error('Failed to generate targeted practice questions. Please try again.')
      }
    }),

  // Generate custom exam with specific parameters
  generateCustomExam: publicProcedure
    .input(z.object({
      totalQuestions: z.number().min(10).max(100),
      domains: z.array(z.nativeEnum(Domain)).min(1),
      difficulty: z.nativeEnum(Difficulty),
      pbqCount: z.number().min(0).max(20).optional(),
      timeLimit: z.number().min(10).max(180).optional(), // minutes
      questionTypes: z.array(z.string()).optional()
    }))
    .mutation(async ({ input }) => {
      try {
        const questions = await dynamicExamGenerator.generateExam({
          totalQuestions: input.totalQuestions,
          domains: input.domains,
          includeAI: true,
          aiQuestionRatio: 1.0,
          difficulty: input.difficulty,
          pbqCount: input.pbqCount
        })
        
        return {
          success: true,
          questions,
          metadata: {
            totalQuestions: questions.length,
            estimatedTime: input.timeLimit || Math.ceil(questions.length * 1.5),
            domains: input.domains,
            difficulty: input.difficulty,
            customConfiguration: true
          }
        }
      } catch (error) {
        console.error('Failed to generate custom exam:', error)
        throw new Error('Failed to generate custom exam. Please try again.')
      }
    }),

  // Get exam generation status and capabilities
  getGenerationCapabilities: publicProcedure
    .query(async () => {
      return {
        maxQuestionsPerSession: 100,
        supportedDomains: Object.values(Domain),
        supportedDifficulties: Object.values(Difficulty),
        supportedQuestionTypes: [
          'MULTIPLE_CHOICE',
          'MULTIPLE_RESPONSE', 
          'DRAG_DROP',
          'CLI_SIMULATION',
          'NETWORK_DIAGRAM',
          'SCENARIO_BASED'
        ],
        estimatedGenerationTime: {
          perQuestion: 2000, // milliseconds
          maxConcurrent: 10
        },
        features: {
          realTimeGeneration: true,
          adaptiveDifficulty: true,
          domainTargeting: true,
          pbqSupport: true,
          customScenarios: true
        }
      }
    }),

  // Validate generated questions before use
  validateQuestions: publicProcedure
    .input(z.object({
      questions: z.array(z.any()),
      validationLevel: z.enum(['basic', 'detailed']).default('basic')
    }))
    .mutation(async ({ input }) => {
      const validationResults = {
        totalQuestions: input.questions.length,
        validQuestions: 0,
        invalidQuestions: 0,
        warnings: [] as string[],
        errors: [] as string[]
      }

      for (const question of input.questions) {
        try {
          // Basic validation
          if (!question.content || !question.type || !question.domain) {
            validationResults.errors.push(`Question missing required fields: ${question.id || 'unknown'}`)
            validationResults.invalidQuestions++
            continue
          }

          if (!question.correctAnswers || question.correctAnswers.length === 0) {
            validationResults.errors.push(`Question has no correct answers: ${question.id}`)
            validationResults.invalidQuestions++
            continue
          }

          if (input.validationLevel === 'detailed') {
            // Additional validation for detailed mode
            if (question.content.length < 50) {
              validationResults.warnings.push(`Question content seems too short: ${question.id}`)
            }

            if (!question.explanation || question.explanation.length < 100) {
              validationResults.warnings.push(`Question explanation seems insufficient: ${question.id}`)
            }
          }

          validationResults.validQuestions++
        } catch (error) {
          validationResults.errors.push(`Validation error for question ${question.id}: ${error}`)
          validationResults.invalidQuestions++
        }
      }

      return {
        isValid: validationResults.invalidQuestions === 0,
        results: validationResults,
        recommendation: validationResults.invalidQuestions > 0 
          ? 'Some questions failed validation. Consider regenerating.'
          : 'All questions passed validation.'
      }
    })
})