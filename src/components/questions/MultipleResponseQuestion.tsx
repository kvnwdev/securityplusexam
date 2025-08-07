"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";

interface MultipleResponseQuestionProps {
  question: Question;
  selectedAnswers?: string[];
  onAnswerChange: (answers: string[]) => void;
  showExplanation?: boolean;
  disabled?: boolean;
}

export default function MultipleResponseQuestion({
  question,
  selectedAnswers = [],
  onAnswerChange,
  showExplanation = false,
  disabled = false,
}: MultipleResponseQuestionProps) {
  const options = question.options || [];

  const handleOptionToggle = (optionId: string) => {
    if (disabled) return;

    const newAnswers = selectedAnswers.includes(optionId)
      ? selectedAnswers.filter((id) => id !== optionId)
      : [...selectedAnswers, optionId];

    onAnswerChange(newAnswers);
  };

  return (
    <div className="space-y-4">
      <div className="prose max-w-none">
        <h3 className="text-lg font-semibold text-foreground">
          {question.content}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Select all that apply.
        </p>
      </div>

      <div className="space-y-3">
        {options.map((option, index) => {
          const optionId = String.fromCharCode(65 + index);
          const isSelected = selectedAnswers.includes(optionId);
          const isCorrect = question.correctAnswers.includes(optionId);

          let optionClass =
            "flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-colors ";

          if (disabled) {
            if (showExplanation) {
              if (isCorrect) {
                optionClass += "bg-success/10 border-success text-success-foreground";
              } else if (isSelected && !isCorrect) {
                optionClass += "bg-destructive/10 border-destructive text-destructive-foreground";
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
                type="checkbox"
                value={optionId}
                checked={isSelected}
                onChange={() => handleOptionToggle(optionId)}
                disabled={disabled}
                className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="flex-1">
                <span className="font-medium">{optionId}.</span> {option.text}
              </span>
              {showExplanation && isCorrect && (
                <svg
                  className="h-5 w-5 text-success"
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
              {showExplanation && isSelected && !isCorrect && (
                <svg
                  className="h-5 w-5 text-destructive"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </label>
          );
        })}
      </div>

      {showExplanation && (
        <div className="mt-6 rounded-lg bg-primary/10 p-4">
          <h4 className="mb-2 font-semibold text-primary">Explanation:</h4>
          <p className="text-foreground">{question.explanation}</p>
        </div>
      )}
    </div>
  );
}
