export const EXAM_DOMAINS = {
  GENERAL_SECURITY_CONCEPTS: {
    name: 'General Security Concepts',
    weight: 12,
    description: 'Foundational security principles, cryptography, and the CIA triad'
  },
  THREATS_VULNERABILITIES_MITIGATIONS: {
    name: 'Threats, Vulnerabilities, and Mitigations',
    weight: 22,
    description: 'Threat actors, attack vectors, and mitigation techniques'
  },
  SECURITY_ARCHITECTURE: {
    name: 'Security Architecture',
    weight: 18,
    description: 'Infrastructure design, data protection, and resilience planning'
  },
  SECURITY_OPERATIONS: {
    name: 'Security Operations',
    weight: 28,
    description: 'Vulnerability management, SIEM, IAM, and incident response'
  },
  SECURITY_PROGRAM_MANAGEMENT: {
    name: 'Security Program Management and Oversight',
    weight: 20,
    description: 'Governance, risk management, compliance, and security awareness'
  }
} as const

export const QUESTION_TYPES = {
  MULTIPLE_CHOICE: 'Multiple Choice',
  MULTIPLE_RESPONSE: 'Multiple Response',
  DRAG_DROP: 'Drag and Drop',
  CLI_SIMULATION: 'CLI Simulation',
  NETWORK_DIAGRAM: 'Network Diagram',
  SCENARIO_BASED: 'Scenario Based'
} as const

export const DIFFICULTY_LEVELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced'
} as const

export const EXAM_CONFIG = {
  MAX_QUESTIONS: 90,
  TIME_LIMIT_MINUTES: 90,
  PASSING_SCORE: 750,
  MIN_SCORE: 100,
  MAX_SCORE: 900,
  PBQ_COUNT_RANGE: [4, 5],
  PBQ_TIME_ESTIMATE_MINUTES: 18
} as const

export const FSRS_CONFIG = {
  INITIAL_STABILITY: 1.0,
  INITIAL_RETRIEVABILITY: 0.9,
  DIFFICULTY_DECAY: 0.95,
  STABILITY_INCREMENT: 1.2,
  MIN_INTERVAL_DAYS: 1,
  MAX_INTERVAL_DAYS: 365
} as const