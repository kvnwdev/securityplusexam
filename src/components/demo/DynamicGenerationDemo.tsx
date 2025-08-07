"use client";

import { useState } from "react";
import { api } from "@/trpc/react";
import { Domain } from "@prisma/client";
import { EXAM_DOMAINS } from "@/lib/constants";
import QuestionRenderer from "../questions/QuestionRenderer";

export default function DynamicGenerationDemo() {
  const [selectedDomain, setSelectedDomain] = useState<Domain>(
    "SECURITY_OPERATIONS",
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({});

  const generateQuestions = api.dynamicExams.generateQuickPractice.useMutation({
    onSuccess: (data) => {
      setGeneratedQuestions(data.questions);
      setCurrentQuestionIndex(0);
      setUserAnswers({});
    },
    onError: (error) => {
      console.error("Generation failed:", error);
      alert("Failed to generate questions. Please check your OpenAI API key.");
    },
  });

  const handleGenerate = () => {
    generateQuestions.mutate({
      domain: selectedDomain,
      questionCount,
      difficulty: "INTERMEDIATE",
    });
  };

  const handleAnswerChange = (questionId: string, answer: any) => {
    setUserAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const currentQuestion = generatedQuestions[currentQuestionIndex];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
        <h1 className="mb-2 text-2xl font-bold">
          🤖 AI Question Generation Demo
        </h1>
        <p className="text-blue-100">
          Experience real-time question generation using OpenAI. Each question
          is unique and tailored to your selected domain and difficulty.
        </p>
      </div>

      {/* Generation Controls */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Generate Questions
        </h2>

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="text-secondary mb-2 block text-sm font-medium">
              Domain
            </label>
            <select
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value as Domain)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
            >
              {Object.entries(EXAM_DOMAINS).map(([key, domain]) => (
                <option key={key} value={key}>
                  {domain.name} ({domain.weight}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-secondary mb-2 block text-sm font-medium">
              Number of Questions
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500"
            >
              <option value={3}>3 Questions (Quick)</option>
              <option value={5}>5 Questions (Standard)</option>
              <option value={10}>10 Questions (Extended)</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generateQuestions.isPending}
          className="flex w-full items-center justify-center rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-white transition-all hover:from-blue-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generateQuestions.isPending ? (
            <>
              <div className="mr-2 h-5 w-5 animate-spin rounded-full border-b-2 border-white"></div>
              Generating Questions with AI...
            </>
          ) : (
            <>🚀 Generate Fresh Questions</>
          )}
        </button>

        {generateQuestions.isPending && (
          <div className="mt-4 rounded-lg bg-blue-50 p-4">
            <div className="flex items-start space-x-3">
              <div className="h-2 w-2 animate-pulse rounded-full bg-blue-600"></div>
              <div className="flex-1 space-y-2">
                <p className="text-sm font-medium text-blue-800">
                  AI Generation in Progress
                </p>
                <div className="space-y-1 text-xs text-blue-600">
                  <div>• Analyzing domain requirements...</div>
                  <div>• Creating unique question scenarios...</div>
                  <div>• Generating realistic answer options...</div>
                  <div>• Crafting detailed explanations...</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Generated Questions Display */}
      {generatedQuestions.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Generated Questions ({generatedQuestions.length})
            </h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of{" "}
                {generatedQuestions.length}
              </span>
            </div>
          </div>

          {currentQuestion && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-sm">
                <span className="rounded bg-blue-100 px-2 py-1 text-blue-800">
                  {currentQuestion.type.replace(/_/g, " ")}
                </span>
                <span className="rounded bg-purple-100 px-2 py-1 text-purple-800">
                  {currentQuestion.difficulty}
                </span>
                <span className="rounded bg-green-100 px-2 py-1 text-green-800">
                  {EXAM_DOMAINS[currentQuestion.domain]?.name}
                </span>
                <span className="rounded bg-yellow-100 px-2 py-1 text-yellow-800">
                  🤖 AI Generated
                </span>
              </div>

              <QuestionRenderer
                question={currentQuestion}
                answer={userAnswers[currentQuestion.id]}
                onAnswerChange={(answer) =>
                  handleAnswerChange(currentQuestion.id, answer)
                }
                showExplanation={!!userAnswers[currentQuestion.id]}
                disabled={false}
              />

              <div className="flex justify-between pt-4">
                <button
                  onClick={() =>
                    setCurrentQuestionIndex(
                      Math.max(0, currentQuestionIndex - 1),
                    )
                  }
                  disabled={currentQuestionIndex === 0}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ← Previous
                </button>
                <button
                  onClick={() =>
                    setCurrentQuestionIndex(
                      Math.min(
                        generatedQuestions.length - 1,
                        currentQuestionIndex + 1,
                      ),
                    )
                  }
                  disabled={
                    currentQuestionIndex === generatedQuestions.length - 1
                  }
                  className="rounded-lg border border-gray-300 px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Generation Stats */}
      {generatedQuestions.length > 0 && (
        <div className="rounded-lg bg-gray-50 p-4">
          <h3 className="mb-2 font-medium text-gray-900">Generation Summary</h3>
          <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              <span className="text-gray-600">Total Questions:</span>
              <div className="font-semibold">{generatedQuestions.length}</div>
            </div>
            <div>
              <span className="text-gray-600">Domain:</span>
              <div className="font-semibold">
                {EXAM_DOMAINS[selectedDomain]?.name}
              </div>
            </div>
            <div>
              <span className="text-gray-600">Question Types:</span>
              <div className="font-semibold">
                {
                  Array.from(new Set(generatedQuestions.map((q) => q.type)))
                    .length
                }{" "}
                types
              </div>
            </div>
            <div>
              <span className="text-gray-600">Answered:</span>
              <div className="font-semibold">
                {Object.keys(userAnswers).length}/{generatedQuestions.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API Key Notice */}
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
        <div className="flex items-start space-x-3">
          <div className="text-yellow-600">⚠️</div>
          <div>
            <h4 className="font-medium text-yellow-800">
              OpenAI API Key Required
            </h4>
            <p className="mt-1 text-sm text-yellow-700">
              Dynamic question generation requires a valid OpenAI API key. Make
              sure your API key is configured in the environment variables. Each
              question generation uses approximately 1-2 cents worth of API
              credits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
