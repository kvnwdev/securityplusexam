'use client'

import { useState, useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import type { Question, CLIConfig } from '@/lib/types'

interface CLISimulationQuestionProps {
  question: Question
  answer?: string[]
  onAnswerChange: (commands: string[]) => void
  showExplanation?: boolean
  disabled?: boolean
}

export default function CLISimulationQuestion({
  question,
  answer = [],
  onAnswerChange,
  showExplanation = false,
  disabled = false
}: CLISimulationQuestionProps) {
  const terminalRef = useRef<HTMLDivElement>(null)
  const terminal = useRef<Terminal | null>(null)
  const [currentInput, setCurrentInput] = useState('')
  const [commandHistory, setCommandHistory] = useState<string[]>(answer)
  const [currentDirectory, setCurrentDirectory] = useState('/home/user')
  
  const config = question.pbqConfig?.config as CLIConfig
  
  if (!config) {
    return <div>Invalid CLI configuration</div>
  }

  useEffect(() => {
    if (terminalRef.current && !terminal.current) {
      terminal.current = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
        theme: {
          background: '#1a1a1a',
          foreground: '#ffffff',
          cursor: '#ffffff',
          selection: '#444444'
        },
        rows: 20,
        cols: 80
      })

      terminal.current.open(terminalRef.current)
      
      // Display initial state
      terminal.current.writeln(config.initialState)
      terminal.current.write(`${currentDirectory}$ `)

      // Handle input
      let currentLine = ''
      terminal.current.onKey(({ key, domEvent }) => {
        if (disabled) return

        const char = key
        
        if (domEvent.key === 'Enter') {
          terminal.current?.writeln('')
          if (currentLine.trim()) {
            handleCommand(currentLine.trim())
          }
          currentLine = ''
          terminal.current?.write(`${currentDirectory}$ `)
        } else if (domEvent.key === 'Backspace') {
          if (currentLine.length > 0) {
            currentLine = currentLine.slice(0, -1)
            terminal.current?.write('\b \b')
          }
        } else if (char.length === 1 && !domEvent.ctrlKey && !domEvent.altKey && !domEvent.metaKey) {
          currentLine += char
          terminal.current?.write(char)
        }
      })
    }

    return () => {
      if (terminal.current) {
        terminal.current.dispose()
        terminal.current = null
      }
    }
  }, [disabled])

  const handleCommand = (command: string) => {
    const newHistory = [...commandHistory, command]
    setCommandHistory(newHistory)
    onAnswerChange(newHistory)

    // Find matching command in config
    const matchingCommand = config.commands.find(cmd => 
      cmd.command.toLowerCase() === command.toLowerCase()
    )

    if (matchingCommand) {
      terminal.current?.writeln(matchingCommand.output)
      
      // Update directory if it's a cd command
      if (command.startsWith('cd ')) {
        const newDir = command.split(' ')[1]
        if (newDir === '..') {
          const pathParts = currentDirectory.split('/')
          pathParts.pop()
          setCurrentDirectory(pathParts.join('/') || '/')
        } else if (newDir.startsWith('/')) {
          setCurrentDirectory(newDir)
        } else {
          setCurrentDirectory(`${currentDirectory}/${newDir}`)
        }
      }
    } else {
      terminal.current?.writeln(`bash: ${command}: command not found`)
    }
  }

  const resetTerminal = () => {
    if (terminal.current) {
      terminal.current.clear()
      terminal.current.writeln(config.initialState)
      terminal.current.write(`${currentDirectory}$ `)
    }
    setCommandHistory([])
    onAnswerChange([])
  }

  const checkSolution = () => {
    const requiredCommands = config.commands
      .filter(cmd => cmd.isCorrect)
      .map(cmd => cmd.command.toLowerCase())
    
    const userCommands = commandHistory.map(cmd => cmd.toLowerCase())
    
    return requiredCommands.every(reqCmd => 
      userCommands.some(userCmd => userCmd === reqCmd)
    )
  }

  return (
    <div className="space-y-4">
      <div className="prose max-w-none">
        <h3 className="text-lg font-semibold text-gray-900">
          {question.content}
        </h3>
      </div>

      <div className="bg-gray-900 rounded-lg p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-green-400 text-sm font-mono">Terminal</span>
          {!disabled && (
            <button
              onClick={resetTerminal}
              className="px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600"
            >
              Reset
            </button>
          )}
        </div>
        
        <div ref={terminalRef} className="w-full" />
      </div>

      {config.hints && config.hints.length > 0 && !showExplanation && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="font-semibold text-yellow-800 mb-2">Hints:</h4>
          <ul className="text-yellow-700 text-sm space-y-1">
            {config.hints.map((hint, index) => (
              <li key={index}>• {hint}</li>
            ))}
          </ul>
        </div>
      )}

      {commandHistory.length > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-semibold text-gray-800 mb-2">Commands Executed:</h4>
          <div className="font-mono text-sm space-y-1">
            {commandHistory.map((cmd, index) => (
              <div key={index} className="text-gray-600">
                ${cmd}
              </div>
            ))}
          </div>
        </div>
      )}

      {showExplanation && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Explanation:</h4>
            <p className="text-blue-800">{question.explanation}</p>
          </div>
          
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-semibold text-green-900 mb-2">Expected Solution:</h4>
            <div className="font-mono text-sm space-y-1">
              {config.commands
                .filter(cmd => cmd.isCorrect)
                .map((cmd, index) => (
                  <div key={index} className="text-green-800">
                    $ {cmd.command}
                  </div>
                ))}
            </div>
            <div className="mt-2 text-green-800 text-sm">
              <strong>Expected Output:</strong>
              <pre className="mt-1 whitespace-pre-wrap">{config.expectedOutput}</pre>
            </div>
          </div>

          <div className={`p-4 rounded-lg ${checkSolution() ? 'bg-green-50' : 'bg-red-50'}`}>
            <h4 className={`font-semibold mb-2 ${checkSolution() ? 'text-green-900' : 'text-red-900'}`}>
              Your Solution: {checkSolution() ? 'Correct' : 'Incorrect'}
            </h4>
          </div>
        </div>
      )}
    </div>
  )
}