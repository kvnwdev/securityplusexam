import OpenAI from 'openai'
import { env } from '@/env'
import type { Domain, QuestionType, Difficulty } from '@prisma/client'
import type { Question, QuestionOption, PBQConfig } from './types'
import { EXAM_DOMAINS } from './constants'

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
})

export interface GenerationRequest {
  domain: Domain
  questionType: QuestionType
  difficulty: Difficulty
  count: number
  topic?: string
  scenario?: string
}

export class QuestionGenerator {
  private getDomainContext(domain: Domain): string {
    const domainInfo = EXAM_DOMAINS[domain]
    return `Domain: ${domainInfo.name} (${domainInfo.weight}% of exam)\nDescription: ${domainInfo.description}`
  }

  private getDifficultyGuidelines(difficulty: Difficulty): string {
    switch (difficulty) {
      case 'BEGINNER':
        return 'Focus on fundamental concepts, definitions, and basic principles. Questions should test recall and basic understanding.'
      case 'INTERMEDIATE':
        return 'Require application of knowledge, scenario analysis, and understanding of relationships between concepts.'
      case 'ADVANCED':
        return 'Involve complex scenarios, critical thinking, analysis of multiple factors, and real-world problem solving.'
    }
  }

  private getQuestionTypeInstructions(type: QuestionType): string {
    switch (type) {
      case 'MULTIPLE_CHOICE':
        return 'Generate a multiple choice question with exactly 4 options (A, B, C, D). Only one option should be correct.'
      case 'MULTIPLE_RESPONSE':
        return 'Generate a multiple response question with 4-6 options where 2-3 options are correct. Clearly indicate which options are correct.'
      case 'DRAG_DROP':
        return 'Generate a drag-and-drop scenario with items to categorize into 2-4 groups. Include clear categories and 6-10 items to sort.'
      case 'CLI_SIMULATION':
        return 'Generate a command-line scenario with specific tasks that require 2-4 commands to complete. Include expected outputs.'
      case 'NETWORK_DIAGRAM':
        return 'Generate a network diagram scenario with devices, connections, and configuration requirements.'
      default:
        return 'Generate a scenario-based question that requires practical application of security concepts.'
    }
  }

  async generateQuestions(request: GenerationRequest): Promise<Question[]> {
    const questions: Question[] = []
    
    for (let i = 0; i < request.count; i++) {
      try {
        const question = await this.generateSingleQuestion(request)
        if (question) {
          questions.push(question)
        }
      } catch (error) {
        console.error(`Failed to generate question ${i + 1}:`, error)
      }
    }

    return questions
  }

  private async generateSingleQuestion(request: GenerationRequest): Promise<Question | null> {
    const domainContext = this.getDomainContext(request.domain)
    const difficultyGuidelines = this.getDifficultyGuidelines(request.difficulty)
    const typeInstructions = this.getQuestionTypeInstructions(request.questionType)

    const systemPrompt = `You are an expert cybersecurity educator creating CompTIA Security+ SY0-701 exam questions. You must:

1. Create original questions that test knowledge without copying actual exam content
2. Follow CompTIA's intellectual property guidelines
3. Focus on practical, real-world scenarios
4. Ensure technical accuracy and clarity
5. Provide educational value through detailed explanations

${domainContext}

Difficulty Level: ${request.difficulty}
${difficultyGuidelines}

Question Type: ${request.questionType}
${typeInstructions}

${request.topic ? `Focus Topic: ${request.topic}` : ''}
${request.scenario ? `Scenario Context: ${request.scenario}` : ''}

Return your response as a JSON object with this exact structure:
{
  "content": "The question text",
  "options": [
    {"id": "A", "text": "Option A text", "isCorrect": false},
    {"id": "B", "text": "Option B text", "isCorrect": true},
    {"id": "C", "text": "Option C text", "isCorrect": false},
    {"id": "D", "text": "Option D text", "isCorrect": false}
  ],
  "correctAnswers": ["B"],
  "explanation": "Detailed explanation of why the answer is correct and why other options are wrong",
  "tags": ["topic1", "topic2"],
  "pbqConfig": null
}`

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: 'Generate a Security+ exam question based on the requirements above.' }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      })

      const content = completion.choices[0]?.message?.content
      if (!content) {
        throw new Error('No content received from OpenAI')
      }

      const generatedData = JSON.parse(content)
      
      // Handle PBQ generation if needed
      let pbqConfig: PBQConfig | undefined
      if (['DRAG_DROP', 'CLI_SIMULATION', 'NETWORK_DIAGRAM'].includes(request.questionType)) {
        pbqConfig = await this.generatePBQConfig(request.questionType, generatedData.content, request.domain)
      }

      const question: Question = {
        id: crypto.randomUUID(),
        content: generatedData.content,
        type: request.questionType,
        domain: request.domain,
        difficulty: request.difficulty,
        weight: 1.0,
        options: generatedData.options,
        correctAnswers: generatedData.correctAnswers,
        explanation: generatedData.explanation,
        tags: generatedData.tags,
        pbqConfig
      }

      return question

    } catch (error) {
      console.error('Error generating question:', error)
      return null
    }
  }

  private async generatePBQConfig(
    type: QuestionType,
    questionContent: string,
    domain: Domain
  ): Promise<PBQConfig | undefined> {
    const systemPrompt = `Generate a detailed configuration for a ${type} performance-based question (PBQ) based on the question content. 
    
    Question: ${questionContent}
    Domain: ${domain}
    
    Return a JSON configuration object specific to the PBQ type.`

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate the ${type} configuration.` }
        ],
        temperature: 0.6,
        max_tokens: 1500,
        response_format: { type: 'json_object' }
      })

      const content = completion.choices[0]?.message?.content
      if (!content) return undefined

      const config = JSON.parse(content)
      
      return {
        type: type.toLowerCase().replace('_', '-') as 'drag-drop' | 'cli-simulation' | 'network-diagram',
        config
      }

    } catch (error) {
      console.error('Error generating PBQ config:', error)
      return undefined
    }
  }

  async generateBulkQuestions(
    domain: Domain,
    questionCounts: Record<QuestionType, number>,
    difficulty: Difficulty = 'INTERMEDIATE'
  ): Promise<Question[]> {
    const allQuestions: Question[] = []

    for (const [questionType, count] of Object.entries(questionCounts)) {
      if (count > 0) {
        const request: GenerationRequest = {
          domain,
          questionType: questionType as QuestionType,
          difficulty,
          count
        }

        const questions = await this.generateQuestions(request)
        allQuestions.push(...questions)
      }
    }

    return allQuestions
  }

  async generateExamSet(domains: Domain[], totalQuestions: number): Promise<Question[]> {
    const allQuestions: Question[] = []
    
    // Distribute questions across domains based on exam weights
    for (const domain of domains) {
      const domainInfo = EXAM_DOMAINS[domain]
      const domainQuestionCount = Math.round((domainInfo.weight / 100) * totalQuestions)
      
      if (domainQuestionCount > 0) {
        // Mix of question types for each domain
        const typeDistribution: Record<QuestionType, number> = {
          MULTIPLE_CHOICE: Math.ceil(domainQuestionCount * 0.6),
          MULTIPLE_RESPONSE: Math.ceil(domainQuestionCount * 0.2),
          DRAG_DROP: Math.ceil(domainQuestionCount * 0.1),
          CLI_SIMULATION: Math.ceil(domainQuestionCount * 0.05),
          NETWORK_DIAGRAM: Math.ceil(domainQuestionCount * 0.05),
          SCENARIO_BASED: 0
        }

        // Adjust to match exact count
        const totalGenerated = Object.values(typeDistribution).reduce((a, b) => a + b, 0)
        if (totalGenerated > domainQuestionCount) {
          typeDistribution.MULTIPLE_CHOICE -= (totalGenerated - domainQuestionCount)
        }

        const domainQuestions = await this.generateBulkQuestions(domain, typeDistribution)
        allQuestions.push(...domainQuestions.slice(0, domainQuestionCount))
      }
    }

    // Shuffle questions
    return allQuestions.sort(() => Math.random() - 0.5)
  }

  async validateQuestion(question: Question): Promise<{
    isValid: boolean
    issues: string[]
    suggestions: string[]
  }> {
    const systemPrompt = `You are a cybersecurity education expert. Review this Security+ question for:
1. Technical accuracy
2. Clarity and readability
3. Appropriate difficulty level
4. Compliance with CompTIA guidelines
5. Educational value

Return a JSON object with validation results.`

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify(question, null, 2) }
        ],
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      })

      const content = completion.choices[0]?.message?.content
      if (!content) {
        return {
          isValid: false,
          issues: ['Could not validate question'],
          suggestions: []
        }
      }

      return JSON.parse(content)

    } catch (error) {
      console.error('Error validating question:', error)
      return {
        isValid: false,
        issues: ['Validation error occurred'],
        suggestions: []
      }
    }
  }
}