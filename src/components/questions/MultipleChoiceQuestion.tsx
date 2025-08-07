"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";

interface MultipleChoiceQuestionProps {
  question: Question;
  selectedAnswer?: string;
  onAnswerChange: (answer: string) => void;
  showExplanation?: boolean;
  disabled?: boolean;
}

export default function MultipleChoiceQuestion({
  question,
  selectedAnswer,
  onAnswerChange,
  showExplanation = false,
  disabled = false,
}: MultipleChoiceQuestionProps) {
  const options = question.options || [];

  return (
    <div className="space-y-4">
      <div className="prose max-w-none">
        <h3 className="text-foreground text-lg font-semibold">
          {question.content}
        </h3>
      </div>

      <div className="space-y-3">
        {options.map((option, index) => {
          const optionId = String.fromCharCode(65 + index);
          const isSelected = selectedAnswer === optionId;
          const isCorrect = question.correctAnswers.includes(optionId);

          let optionClass =
            "flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-colors ";

          if (disabled) {
            if (showExplanation) {
              if (isCorrect) {
                optionClass +=
                  "bg-success/10 border-success text-success-foreground";
              } else if (isSelected && !isCorrect) {
                optionClass +=
                  "bg-destructive/10 border-destructive text-destructive-foreground";
              } else {
                optionClass += "bg-muted border-border text-muted-foreground";
              }
            } else {
              optionClass +=
                "bg-muted border-border text-muted-foreground cursor-not-allowed";
            }
          } else {
            if (isSelected) {
              optionClass += "bg-primary/10 border-primary text-primary";
            } else {
              optionClass +=
                "bg-card border-border hover:bg-accent text-foreground";
            }
          }

          return (
            <label key={option.id} className={optionClass}>
              <input
                type="radio"
                name={`question-${question.id}`}
                value={optionId}
                checked={isSelected}
                onChange={(e) => onAnswerChange(e.target.value)}
                disabled={disabled}
                className="border-border text-primary focus:ring-primary mt-1 h-4 w-4"
              />
              <span className="flex-1">
                <span className="font-medium">{optionId}.</span> {option.text}
              </span>
              {showExplanation && isCorrect && (
                <svg
                  className="text-success h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </label>
          );
        })}
      </div>

      {showExplanation && (
        <div className="bg-primary/10 mt-6 rounded-lg p-4">
          <h4 className="text-primary mb-2 font-semibold">Explanation:</h4>
          <p className="text-foreground">{question.explanation}</p>
        </div>
      )}
    </div>
  );
}
