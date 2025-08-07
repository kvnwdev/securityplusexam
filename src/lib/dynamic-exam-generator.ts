import { QuestionGenerator } from './question-generator'
import { QuestionSelector } from './question-selector'
import type { Domain, QuestionType, Difficulty } from '@prisma/client'
import type { Question } from './types'
import { EXAM_DOMAINS } from './constants'

export interface DynamicExamConfig {
  totalQuestions: number
  domains: Domain[]
  includeAI: boolean
  aiQuestionRatio: number // 0.0 to 1.0 - percentage of AI-generated questions
  difficulty: Difficulty
  pbqCount?: number
}

export class DynamicExamGenerator {
  private questionGenerator = new QuestionGenerator()
  private questionSelector = new QuestionSelector()

  async generateExam(config: DynamicExamConfig): Promise<Question[]> {
    const allQuestions: Question[] = []
    
    // Calculate questions per domain based on exam weights
    const domainDistribution = this.calculateDomainDistribution(config.domains, config.totalQuestions)
    
    for (const [domain, questionCount] of Object.entries(domainDistribution)) {
      if (questionCount > 0) {
        const domainQuestions = await this.generateDomainQuestions(
          domain as Domain,
          questionCount,
          config
        )
        allQuestions.push(...domainQuestions)
      }
    }

    // Shuffle questions to randomize order
    return this.shuffleArray(allQuestions)
  }

  private calculateDomainDistribution(domains: Domain[], totalQuestions: number): Record<string, number> {
    const distribution: Record<string, number> = {}
    let remainingQuestions = totalQuestions
    
    // Calculate total weight of selected domains
    const totalWeight = domains.reduce((sum, domain) => {
      return sum + EXAM_DOMAINS[domain].weight
    }, 0)

    // Distribute questions proportionally
    domains.forEach((domain, index) => {
      const domainWeight = EXAM_DOMAINS[domain].weight
      const proportion = domainWeight / totalWeight
      
      if (index === domains.length - 1) {
        // Last domain gets remaining questions to avoid rounding issues
        distribution[domain] = remainingQuestions
      } else {
        const domainQuestions = Math.round(proportion * totalQuestions)
        distribution[domain] = domainQuestions
        remainingQuestions -= domainQuestions
      }
    })

    return distribution
  }

  private async generateDomainQuestions(
    domain: Domain,
    questionCount: number,
    config: DynamicExamConfig
  ): Promise<Question[]> {
    // Determine question type distribution for this domain
    const typeDistribution = this.getQuestionTypeDistribution(domain, questionCount, config.pbqCount)
    const allQuestions: Question[] = []

    for (const [questionType, count] of Object.entries(typeDistribution)) {
      if (count > 0) {
        const questions = await this.generateQuestionsOfType(
          domain,
          questionType as QuestionType,
          count,
          config
        )
        allQuestions.push(...questions)
      }
    }

    return allQuestions
  }

  private getQuestionTypeDistribution(
    domain: Domain,
    totalCount: number,
    pbqCount?: number
  ): Record<QuestionType, number> {
    const distribution: Record<QuestionType, number> = {
      MULTIPLE_CHOICE: 0,
      MULTIPLE_RESPONSE: 0,
      DRAG_DROP: 0,
      CLI_SIMULATION: 0,
      NETWORK_DIAGRAM: 0,
      SCENARIO_BASED: 0
    }

    // Reserve questions for PBQs if specified
    const reservedPBQs = pbqCount ? Math.min(pbqCount, Math.floor(totalCount * 0.3)) : 0
    const remainingForMC = totalCount - reservedPBQs

    // Distribute PBQs based on domain relevance
    if (reservedPBQs > 0) {
      switch (domain) {
        case 'SECURITY_OPERATIONS':
          distribution.CLI_SIMULATION = Math.ceil(reservedPBQs * 0.4)
          distribution.DRAG_DROP = Math.ceil(reservedPBQs * 0.4)
          distribution.NETWORK_DIAGRAM = Math.floor(reservedPBQs * 0.2)
          break
        case 'SECURITY_ARCHITECTURE':
          distribution.NETWORK_DIAGRAM = Math.ceil(reservedPBQs * 0.5)
          distribution.DRAG_DROP = Math.ceil(reservedPBQs * 0.3)
          distribution.CLI_SIMULATION = Math.floor(reservedPBQs * 0.2)
          break
        case 'THREATS_VULNERABILITIES_MITIGATIONS':
          distribution.DRAG_DROP = Math.ceil(reservedPBQs * 0.6)
          distribution.SCENARIO_BASED = Math.floor(reservedPBQs * 0.4)
          break
        default:
          distribution.DRAG_DROP = Math.ceil(reservedPBQs * 0.7)
          distribution.SCENARIO_BASED = Math.floor(reservedPBQs * 0.3)
      }
    }

    // Distribute remaining questions between MC and MR
    distribution.MULTIPLE_CHOICE = Math.ceil(remainingForMC * 0.7)
    distribution.MULTIPLE_RESPONSE = Math.floor(remainingForMC * 0.3)

    return distribution
  }

  private async generateQuestionsOfType(
    domain: Domain,
    questionType: QuestionType,
    count: number,
    config: DynamicExamConfig
  ): Promise<Question[]> {
    const questions: Question[] = []
    
    // Generate questions in parallel for better performance
    const promises = Array(count).fill(null).map(async (_, index) => {
      try {
        const topic = this.selectRandomTopic(domain)
        const scenario = this.generateScenario(domain, questionType)
        
        const generationRequest = {
          domain,
          questionType,
          difficulty: config.difficulty,
          count: 1,
          topic,
          scenario
        }

        const generatedQuestions = await this.questionGenerator.generateQuestions(generationRequest)
        return generatedQuestions[0] || null
      } catch (error) {
        console.error(`Failed to generate question ${index + 1} for ${domain}:`, error)
        return null
      }
    })

    const results = await Promise.all(promises)
    questions.push(...results.filter(q => q !== null) as Question[])

    return questions
  }

  private selectRandomTopic(domain: Domain): string {
    const topics: Record<Domain, string[]> = {
      GENERAL_SECURITY_CONCEPTS: [
        'CIA Triad', 'Authentication vs Authorization', 'Cryptography basics',
        'Security controls', 'Risk management', 'Compliance frameworks',
        'Security awareness', 'Physical security'
      ],
      THREATS_VULNERABILITIES_MITIGATIONS: [
        'Malware types', 'Social engineering', 'Network attacks',
        'Web application vulnerabilities', 'Wireless security threats',
        'Cloud security risks', 'IoT vulnerabilities', 'Threat intelligence'
      ],
      SECURITY_ARCHITECTURE: [
        'Network segmentation', 'DMZ configuration', 'VPN design',
        'Zero trust architecture', 'Cloud security architecture',
        'Identity and access management', 'Data protection strategies',
        'Backup and recovery planning'
      ],
      SECURITY_OPERATIONS: [
        'SIEM implementation', 'Log analysis', 'Incident response',
        'Vulnerability scanning', 'Penetration testing', 'Security monitoring',
        'Forensics procedures', 'Business continuity planning'
      ],
      SECURITY_PROGRAM_MANAGEMENT: [
        'Risk assessment', 'Security policies', 'Vendor management',
        'Security training programs', 'Compliance auditing',
        'Security metrics', 'Budget planning', 'Governance frameworks'
      ]
    }

    const domainTopics = topics[domain] || []
    return domainTopics[Math.floor(Math.random() * domainTopics.length)]
  }

  private generateScenario(domain: Domain, questionType: QuestionType): string {
    const scenarios: Record<Domain, Record<QuestionType, string[]>> = {
      SECURITY_OPERATIONS: {
        MULTIPLE_CHOICE: [
          'You are a SOC analyst reviewing security logs',
          'During a security incident investigation, you discover',
          'While monitoring network traffic, you notice'
        ],
        MULTIPLE_RESPONSE: [
          'Your organization needs to implement a SIEM solution. Which factors should you consider?',
          'An employee reports suspicious email activity. What steps should you take?'
        ],
        CLI_SIMULATION: [
          'Configure a firewall rule to block suspicious traffic',
          'Analyze system logs to identify security events',
          'Set up network monitoring tools'
        ],
        DRAG_DROP: [
          'Match incident response phases with their appropriate actions',
          'Categorize security tools by their primary function'
        ],
        NETWORK_DIAGRAM: [
          'Design a secure network topology for a branch office',
          'Configure security zones for a corporate network'
        ],
        SCENARIO_BASED: [
          'A data breach has been detected in your organization',
          'Employees are reporting slow network performance'
        ]
      },
      SECURITY_ARCHITECTURE: {
        MULTIPLE_CHOICE: [
          'Your company is designing a new data center',
          'You are implementing a zero-trust architecture',
          'The organization is migrating to cloud services'
        ],
        MULTIPLE_RESPONSE: [
          'When designing a secure network architecture, which principles should you follow?',
          'Your organization needs to implement data classification. What categories should you consider?'
        ],
        CLI_SIMULATION: [
          'Configure VPN settings for remote access',
          'Set up network access control (NAC)',
          'Implement network segmentation rules'
        ],
        DRAG_DROP: [
          'Match network security devices with their deployment zones',
          'Categorize data types by their classification levels'
        ],
        NETWORK_DIAGRAM: [
          'Design a secure network architecture for an e-commerce platform',
          'Create a network diagram showing proper security zones'
        ],
        SCENARIO_BASED: [
          'Your organization is implementing a hybrid cloud strategy',
          'A new compliance requirement mandates data encryption'
        ]
      },
      // Add scenarios for other domains...
      THREATS_VULNERABILITIES_MITIGATIONS: {
        MULTIPLE_CHOICE: [
          'During a vulnerability assessment, you discover',
          'An attacker is attempting to exploit',
          'Your organization received a threat intelligence report'
        ],
        MULTIPLE_RESPONSE: [
          'What are the characteristics of a sophisticated APT attack?',
          'Which mitigation strategies are effective against ransomware?'
        ],
        CLI_SIMULATION: [
          'Perform a vulnerability scan using Nmap',
          'Analyze malware using command-line tools',
          'Configure intrusion detection rules'
        ],
        DRAG_DROP: [
          'Match attack types with their corresponding mitigation strategies',
          'Categorize vulnerabilities by their severity levels'
        ],
        NETWORK_DIAGRAM: [
          'Identify potential attack vectors in this network',
          'Design defenses against common network attacks'
        ],
        SCENARIO_BASED: [
          'Your organization has been targeted by a phishing campaign',
          'A critical vulnerability was discovered in your web application'
        ]
      },
      GENERAL_SECURITY_CONCEPTS: {
        MULTIPLE_CHOICE: [
          'Your organization is implementing a new security policy',
          'You need to explain security concepts to management',
          'A compliance audit requires documentation of'
        ],
        MULTIPLE_RESPONSE: [
          'What are the key components of an effective security program?',
          'Which factors should be considered when selecting cryptographic algorithms?'
        ],
        CLI_SIMULATION: [
          'Generate and manage cryptographic keys',
          'Configure basic security settings',
          'Implement access controls'
        ],
        DRAG_DROP: [
          'Match security controls with their categories',
          'Organize security concepts by their domains'
        ],
        NETWORK_DIAGRAM: [
          'Illustrate the flow of authentication in a system',
          'Design a basic secure communication channel'
        ],
        SCENARIO_BASED: [
          'Your company needs to comply with new regulations',
          'Management is asking for security awareness training'
        ]
      },
      SECURITY_PROGRAM_MANAGEMENT: {
        MULTIPLE_CHOICE: [
          'You are developing a security governance framework',
          'The board of directors is requesting a security assessment',
          'Your organization needs to manage third-party risks'
        ],
        MULTIPLE_RESPONSE: [
          'What elements should be included in a comprehensive risk assessment?',
          'Which metrics are most valuable for measuring security program effectiveness?'
        ],
        CLI_SIMULATION: [
          'Generate security compliance reports',
          'Configure audit logging settings',
          'Set up security monitoring dashboards'
        ],
        DRAG_DROP: [
          'Match governance frameworks with their primary focus areas',
          'Organize risk management activities by their phases'
        ],
        NETWORK_DIAGRAM: [
          'Design an organizational security structure',
          'Illustrate the flow of security reporting and escalation'
        ],
        SCENARIO_BASED: [
          'Your organization is preparing for a compliance audit',
          'The security budget needs to be justified to executives'
        ]
      }
    }

    const domainScenarios = scenarios[domain]?.[questionType] || ['Generic security scenario']
    return domainScenarios[Math.floor(Math.random() * domainScenarios.length)]
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled
  }

  // Generate a quick practice session with fewer questions
  async generateQuickPractice(
    domain?: Domain,
    questionCount: number = 10,
    difficulty: Difficulty = 'INTERMEDIATE'
  ): Promise<Question[]> {
    const domains = domain ? [domain] : Object.keys(EXAM_DOMAINS) as Domain[]
    
    return this.generateExam({
      totalQuestions: questionCount,
      domains,
      includeAI: true,
      aiQuestionRatio: 1.0,
      difficulty,
      pbqCount: Math.min(2, Math.floor(questionCount * 0.2))
    })
  }

  // Generate a full practice exam
  async generateFullExam(
    domains: Domain[] = Object.keys(EXAM_DOMAINS) as Domain[],
    difficulty: Difficulty = 'INTERMEDIATE'
  ): Promise<Question[]> {
    return this.generateExam({
      totalQuestions: 90,
      domains,
      includeAI: true,
      aiQuestionRatio: 1.0,
      difficulty,
      pbqCount: 5
    })
  }

  // Generate targeted practice for weak areas
  async generateTargetedPractice(
    weakDomains: Domain[],
    questionCount: number = 20,
    difficulty: Difficulty = 'INTERMEDIATE'
  ): Promise<Question[]> {
    return this.generateExam({
      totalQuestions: questionCount,
      domains: weakDomains,
      includeAI: true,
      aiQuestionRatio: 1.0,
      difficulty,
      pbqCount: Math.floor(questionCount * 0.25)
    })
  }
}