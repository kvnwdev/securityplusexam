import type { Domain, QuestionType, Difficulty } from '@prisma/client'

export interface QuestionOption {
  id: string
  text: string
  isCorrect: boolean
}

export interface Question {
  id: string
  content: string
  type: QuestionType
  domain: Domain
  difficulty: Difficulty
  weight: number
  options?: QuestionOption[]
  correctAnswers: string[]
  explanation: string
  tags?: string[]
  pbqConfig?: PBQConfig
}

export interface PBQConfig {
  type: 'drag-drop' | 'cli-simulation' | 'network-diagram' | 'scenario'
  config: DragDropConfig | CLIConfig | NetworkConfig | ScenarioConfig
}

export interface DragDropConfig {
  items: DragDropItem[]
  zones: DropZone[]
  instructions: string
}

export interface DragDropItem {
  id: string
  text: string
  category?: string
}

export interface DropZone {
  id: string
  label: string
  acceptsCategories?: string[]
  correctItems: string[]
}

export interface CLIConfig {
  initialState: string
  commands: CLICommand[]
  expectedOutput: string
  hints?: string[]
}

export interface CLICommand {
  command: string
  output: string
  isCorrect: boolean
}

export interface NetworkConfig {
  nodes: NetworkNode[]
  connections: NetworkConnection[]
  instructions: string
}

export interface NetworkNode {
  id: string
  type: 'device' | 'network' | 'cloud'
  label: string
  position: { x: number; y: number }
  properties?: Record<string, any>
}

export interface NetworkConnection {
  id: string
  source: string
  target: string
  type: 'ethernet' | 'wifi' | 'vpn' | 'firewall'
  properties?: Record<string, any>
}

export interface ScenarioConfig {
  scenario: string
  tasks: ScenarioTask[]
}

export interface ScenarioTask {
  id: string
  description: string
  type: 'selection' | 'configuration' | 'analysis'
  options?: string[]
  correctAnswer: string | string[]
}

export interface ExamSession {
  id: string
  userId: string
  mode: 'study' | 'exam'
  domain?: Domain
  questions: Question[]
  currentQuestionIndex: number
  answers: Record<string, any>
  startedAt: Date
  timeRemaining?: number
  score?: number
}

export interface UserProgress {
  questionId: string
  domain: Domain
  difficulty: Difficulty
  stability: number
  retrievability: number
  lastReviewed: Date
  nextReview: Date
  reviewCount: number
  correctCount: number
}

export interface PerformanceAnalytics {
  overallScore: number
  domainScores: Record<Domain, number>
  weakAreas: Domain[]
  strongAreas: Domain[]
  recommendedStudyTime: number
  progressTrend: 'improving' | 'declining' | 'stable'
}