'use client'

import type { Question } from '@/lib/types'
import MultipleChoiceQuestion from './MultipleChoiceQuestion'
import MultipleResponseQuestion from './MultipleResponseQuestion'
import DragDropQuestion from './DragDropQuestion'
import CLISimulationQuestion from './CLISimulationQuestion'
import NetworkDiagramQuestion from './NetworkDiagramQuestion'

interface QuestionRendererProps {
  question: Question
  answer?: any
  onAnswerChange: (answer: any) => void
  showExplanation?: boolean
  disabled?: boolean
}

export default function QuestionRenderer({
  question,
  answer,
  onAnswerChange,
  showExplanation = false,
  disabled = false
}: QuestionRendererProps) {
  switch (question.type) {
    case 'MULTIPLE_CHOICE':
      return (
        <MultipleChoiceQuestion
          question={question}
          selectedAnswer={answer}
          onAnswerChange={onAnswerChange}
          showExplanation={showExplanation}
          disabled={disabled}
        />
      )
    
    case 'MULTIPLE_RESPONSE':
      return (
        <MultipleResponseQuestion
          question={question}
          selectedAnswers={answer || []}
          onAnswerChange={onAnswerChange}
          showExplanation={showExplanation}
          disabled={disabled}
        />
      )
    
    case 'DRAG_DROP':
      return (
        <DragDropQuestion
          question={question}
          answer={answer}
          onAnswerChange={onAnswerChange}
          showExplanation={showExplanation}
          disabled={disabled}
        />
      )
    
    case 'CLI_SIMULATION':
      return (
        <CLISimulationQuestion
          question={question}
          answer={answer}
          onAnswerChange={onAnswerChange}
          showExplanation={showExplanation}
          disabled={disabled}
        />
      )
    
    case 'NETWORK_DIAGRAM':
      return (
        <NetworkDiagramQuestion
          question={question}
          answer={answer}
          onAnswerChange={onAnswerChange}
          showExplanation={showExplanation}
          disabled={disabled}
        />
      )
    
    default:
      return (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-800">
            Question type "{question.type}" is not yet supported.
          </p>
        </div>
      )
  }
}