import { DebateFormatCourse, FormatDetails } from '../types';

export const DEBATE_FORMATS: FormatDetails[] = [
  {
    id: 'policy',
    name: 'Policy Debate',
    shortName: 'Policy',
    tagline: 'Evidence-based policy analysis & speed',
    description: 'A two-on-two debate format focused on a specific government policy change. Highly technical, evidence-heavy, and relies on structural arguments like plans, disadvantages, topicality, and critiques.',
    icon: 'FileText',
    color: '#A855F7', // Primary Purple
    keyConcepts: ['Affirmative Plan', 'Disadvantages (DAs)', 'Topicality', 'Counterplans', 'Solvency']
  },
  {
    id: 'public_forum',
    name: 'Public Forum',
    shortName: 'PF',
    tagline: 'Persuasive advocacy for the general public',
    description: 'A two-on-two format designed to mimic real-world public discussions. Topics change frequently and are debated using clear, persuasive language accessible to a "lay" (non-technical) judge.',
    icon: 'Users',
    color: '#F97316', // Secondary Orange
    keyConcepts: ['Constructive Speeches', 'Crossfire Round', 'Summary Speeches', 'Final Focus', 'Lay Appeal']
  },
  {
    id: 'lincoln_douglas',
    name: 'Lincoln-Douglas',
    shortName: 'LD',
    tagline: 'Value-driven philosophical head-to-head',
    description: 'A one-on-one debate centering on philosophical questions of value and morality. Debaters defend a core value (like Justice or Liberty) and establish a "criterion" to measure that value.',
    icon: 'Scale',
    color: '#22C55E', // Tertiary Green
    keyConcepts: ['Core Value', 'Value Criterion', 'Deontological Ethics', 'Utilitarianism', 'Philosophical Frameworks']
  },
  {
    id: 'british_parliamentary',
    name: 'British Parliamentary',
    shortName: 'BP',
    tagline: 'Eight-debater parliamentary simulation',
    description: 'The standard international university format. Four teams of two compete at once: two representing the Government, and two representing the Opposition. Involves dynamic Points of Information (POIs).',
    icon: 'Building',
    color: '#3B82F6', // Blue
    keyConcepts: ['Prime Minister', 'Leader of Opposition', 'Member Speeches', 'Points of Information (POIs)', 'The Extension']
  },
  {
    id: 'world_schools',
    name: 'World Schools Style',
    shortName: 'World Schools',
    tagline: 'Global style, content, and strategy',
    description: 'A highly structured three-on-three format combining elements of parliamentary debate. Judged on Style (presentation), Content (logic and arguments), and Strategy (response and time management).',
    icon: 'Globe',
    color: '#06B6D4', // Cyan
    keyConcepts: ['Style, Content, Strategy', '3 vs 3 Speakers', 'Reply Speeches', 'Points of Information', 'Principled vs Pragmatic']
  }
];

export const COURSES: DebateFormatCourse[] = [
  {
    format: 'policy',
    modules: [
      {
        id: 'policy_mod1',
        title: 'Constructing the Plan',
        description: 'Learn how to outline a policy plan, prove inherency, and demonstrate solvency.',
        xpReward: 100,
        isUnlocked: true,
        isCompleted: false,
        questions: [
          {
            id: 'pol_q1',
            type: 'multiple_choice',
            instruction: 'Identify the core requirement of an Affirmative plan.',
            prompt: 'In Policy Debate, which stock issue establishes that the current system is not already solving the problem and requires a structural policy change?',
            options: [
              'Solvency (the plan works)',
              'Inherency (the barrier exists)',
              'Harms (the problem is bad)',
              'Topicality (the plan is legal)'
            ],
            correctAnswer: 'Inherency (the barrier exists)',
            explanation: 'Inherency proves that there is a structural, attitudinal, or legal barrier in the status quo preventing the harms from being resolved. Without it, the judge will assume the system is already fixing itself.'
          },
          {
            id: 'pol_q2',
            type: 'rebuttal_builder',
            instruction: 'Arrange these elements in the correct logical order for an Affirmative Constructive (1AC) case speech:',
            prompt: 'Organize your stock issues to build a coherent case from problem to solution.',
            options: [
              'Plan Text: The specific government action proposed.',
              'Harms: The severe ongoing problems in the status quo.',
              'Solvency: Evidence showing how the proposed plan resolves the harms.',
              'Inherency: Evidence that the current system cannot solve this on its own.'
            ],
            correctAnswer: [
              'Harms: The severe ongoing problems in the status quo.',
              'Inherency: Evidence that the current system cannot solve this on its own.',
              'Plan Text: The specific government action proposed.',
              'Solvency: Evidence showing how the proposed plan resolves the harms.'
            ],
            explanation: 'A classic affirmative begins by highlighting the severe Harms in the world, showing why they are Inherently locked in, proposing the Plan Text as a key, and finally demonstrating Solvency!'
          },
          {
            id: 'pol_q3',
            type: 'fallacy_match',
            instruction: 'Spot the logical vulnerability in this Solvency claim:',
            prompt: 'An affirmative team argues: "Implementing a federal carbon tax will immediately solve all ocean acidification worldwide."',
            options: [
              'Correlation is not Causation',
              'Slippery Slope Solvency',
              'Overclaiming / Single-Cause Fallacy',
              'Circular Reasoning Solvency'
            ],
            correctAnswer: 'Overclaiming / Single-Cause Fallacy',
            explanation: 'Ocean acidification has multiple compounding causes (agricultural runoff, general warming, deforestation). Claiming a carbon tax alone solves the *entire* global problem is a massive solvency overclaim!'
          }
        ]
      },
      {
        id: 'policy_mod2',
        title: 'Mastering Disadvantages (DAs)',
        description: 'Learn how to run and defend against negative disadvantages (unintended consequences).',
        xpReward: 120,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'pol_q4',
            type: 'multiple_choice',
            instruction: 'Understand the anatomy of a Disadvantage.',
            prompt: 'Which component of a Disadvantage (DA) argues that the affirmative plan specifically causes the negative outcome to happen, which would not happen otherwise?',
            options: [
              'Uniqueness (the bad thing isn\'t happening yet)',
              'The Link (the plan causes the bad thing)',
              'The Internal Link (how the plan\'s effect leads to the final harm)',
              'The Impact (the catastrophic final harm)'
            ],
            correctAnswer: 'The Link (the plan causes the bad thing)',
            explanation: 'The Link connects the affirmative plan\'s actions directly to the negative disadvantage. Without a clear link, the opponent has no connection to the proposal.'
          },
          {
            id: 'pol_q5',
            type: 'rebuttal_builder',
            instruction: 'As the Affirmative, choose the best combination of arguments to defeat a "Business Confidence Disadvantage":',
            prompt: 'The Negative claims your plan hurts corporate profits and will crash the economy.',
            options: [
              'No Link: Our plan subsidizes green tech, raising corporate confidence.',
              'Non-Unique: Corporate confidence is already at a historic low due to high interest rates.',
              'No Impact: Economic adjustments are routine and do not lead to wars.',
              'Impact Turn: Actually, a temporary drop in heavy manufacturing is good for the climate.'
            ],
            correctAnswer: [
              'Non-Unique: Corporate confidence is already at a historic low due to high interest rates.',
              'No Link: Our plan subsidizes green tech, raising corporate confidence.',
              'No Impact: Economic adjustments are routine and do not lead to wars.'
            ],
            explanation: 'This triple-defense (Non-unique, No Link, and No Impact) forms a airtight "defense shell" that dismantles the opponent\'s chain of logic at every single joint!'
          },
          {
            id: 'pol_q6',
            type: 'stakeholder_sort',
            instruction: 'Categorize these impacts of a carbon tax plan into Affirmative advantages vs. Disadvantages (Negative args):',
            prompt: 'Sort each outcome based on whether it supports the Affirmative or helps the Negative run a DA.',
            options: [
              'Affirmative Advantage: Reduction in coal power plants and massive respiratory health savings',
              'Affirmative Advantage: Accelerated development of domestic battery manufacturing industries',
              'Negative Disadvantage: Increased winter heating bills for low-income rural households',
              'Negative Disadvantage: Immediate retaliatory import tariffs from foreign trading partners'
            ],
            correctAnswer: [
              'Affirmative Advantage: Reduction in coal power plants and massive respiratory health savings',
              'Affirmative Advantage: Accelerated development of domestic battery manufacturing industries',
              'Negative Disadvantage: Increased winter heating bills for low-income rural households',
              'Negative Disadvantage: Immediate retaliatory import tariffs from foreign trading partners'
            ],
            explanation: 'Categorizing impacts lets you weigh Affirmative environmental gains directly against Negative economic and social disruptions, which is the heart of policy analysis.'
          }
        ]
      },
      {
        id: 'policy_mod3',
        title: 'Topicality and Rules',
        description: 'Debate about the boundaries of the resolution itself.',
        xpReward: 150,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'pol_q7',
            type: 'multiple_choice',
            instruction: 'Understand Topicality (T) arguments.',
            prompt: 'Why is Topicality considered a "jurisdictional" voting issue in Policy Debate?',
            options: [
              'Because the judge is required to check local state laws.',
              'Because the Affirmative is only authorized to advocate policies that fall inside the bounds of the national debate topic.',
              'Because it proves the Affirmative plan has bad solvency.',
              'Because the federal government lacks the jurisdiction to execute the plan.'
            ],
            correctAnswer: 'Because the Affirmative is only authorized to advocate policies that fall inside the bounds of the national debate topic.',
            explanation: 'Topicality is a rule of fair play. If the affirmative debates a topic completely unrelated to the resolution, the negative cannot prepare and the debate becomes unfair. Therefore, it is a gateway voting issue.'
          },
          {
            id: 'pol_q8',
            type: 'rebuttal_builder',
            instruction: 'Put the four parts of a standard Topicality (T) shell in their standard order:',
            prompt: 'Build a structured Topicality argument to run against an off-topic affirmative plan.',
            options: [
              'Definition: Provide the dictionary definition of the key word in the resolution.',
              'Violation: Explain why the affirmative plan does not meet this definition.',
              'Standards: Why our definition is fairer for debate (e.g., limits, ground).',
              'Voters: Explain why the judge must vote against them (fairness, education).'
            ],
            correctAnswer: [
              'Definition: Provide the dictionary definition of the key word in the resolution.',
              'Violation: Explain why the affirmative plan does not meet this definition.',
              'Standards: Why our definition is fairer for debate (e.g., limits, ground).',
              'Voters: Explain why the judge must vote against them (fairness, education).'
            ],
            explanation: 'This standard structure (D-V-S-V) is universal across Policy debate. It clearly lays out the rules, shows how they were broken, why that matters, and why they should lose.'
          },
          {
            id: 'pol_q9',
            type: 'multiple_choice',
            instruction: 'Understand Counterplans (CPs).',
            prompt: 'In policy debate, what does it mean for a Negative\'s Counterplan to be "mutually exclusive" with the Affirmative plan?',
            options: [
              'They both use the exact same government agency.',
              'It is physically or logically impossible to implement both the plan and the counterplan at the same time.',
              'They have completely different solvency advocates.',
              'The judge hates both options equally.'
            ],
            correctAnswer: 'It is physically or logically impossible to implement both the plan and the counterplan at the same time.',
            explanation: 'Mutual exclusivity guarantees that the judge has to make a choice. If you can easily do both, the affirmative can just "perm" (propose doing both) and the counterplan ceases to be a reason to vote negative.'
          }
        ]
      }
    ]
  },
  {
    format: 'public_forum',
    modules: [
      {
        id: 'pf_mod1',
        title: 'Case Construction & Lay Appeal',
        description: 'How to write a clear, persuasive case for a citizen judge.',
        xpReward: 100,
        isUnlocked: true,
        isCompleted: false,
        questions: [
          {
            id: 'pf_q1',
            type: 'multiple_choice',
            instruction: 'Determine the target audience for Public Forum.',
            prompt: 'Public Forum debate was specifically created to be judged by:',
            options: [
              'Exclusively retired politicians and lawyers',
              'The general public (parents, teachers, or community members without formal debate training)',
              'Highly technical debaters who prefer speed and specialized jargon',
              'A panel of college professors specializing in logical philosophy'
            ],
            correctAnswer: 'The general public (parents, teachers, or community members without formal debate training)',
            explanation: 'PF was designed to return debate to its civic roots: persuasive, slow, jargon-free advocacy that an everyday citizen (a "lay judge") can follow and find highly convincing.'
          },
          {
            id: 'pf_q2',
            type: 'rebuttal_builder',
            instruction: 'Build a persuasive PF contention paragraph using the PEEL method:',
            prompt: 'Assemble your argument structure to maximize clarity for a citizen judge.',
            options: [
              'Point: Introduce your main claim (e.g., Ban on ride-sharing harms workers).',
              'Explanation: Explain the underlying mechanism of why this happens.',
              'Evidence: Cite concrete statistics or real-world case studies.',
              'Link/Impact: Connect it back to the overall debate round and human lives.'
            ],
            correctAnswer: [
              'Point: Introduce your main claim (e.g., Ban on ride-sharing harms workers).',
              'Explanation: Explain the underlying mechanism of why this happens.',
              'Evidence: Cite concrete statistics or real-world case studies.',
              'Link/Impact: Connect it back to the overall debate round and human lives.'
            ],
            explanation: 'The Point-Explanation-Evidence-Link (PEEL) structure ensures lay judges can easily map your logic, follow your sources, and understand the real-world stakes.'
          },
          {
            id: 'pf_q3',
            type: 'fallacy_match',
            instruction: 'Detect the fallacy in this PF claim:',
            prompt: 'Your opponent argues: "If we don\'t pass universal basic income today, half of all working-class families will starve in the street next month."',
            options: [
              'Ad Hominem',
              'False Dilemma / Slippery Slope',
              'Appeal to Authority',
              'Red Herring'
            ],
            correctAnswer: 'False Dilemma / Slippery Slope',
            explanation: 'This argument sets up an extreme, binary choice (either UBI or mass starvation next month), ignoring all moderate paths, safety nets, or gradual transitions.'
          }
        ]
      },
      {
        id: 'pf_mod2',
        title: 'The Crossfire Round',
        description: 'Learn how to ask strategic questions and defend your position in crossfires.',
        xpReward: 120,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'pf_q4',
            type: 'multiple_choice',
            instruction: 'Identify crossfire etiquette and strategy.',
            prompt: 'In a Public Forum crossfire, which of the following is considered a strategic and polite best-practice?',
            options: [
              'Interrupt your opponent instantly as soon as they start explaining.',
              'Ask a concise, leading question, and then give your opponent a reasonable chance to respond before asking to follow up.',
              'Refuse to answer any questions and spend your time reading new evidence.',
              'Direct your gaze and arguments to your opponent instead of looking at the judge.'
            ],
            correctAnswer: 'Ask a concise, leading question, and then give your opponent a reasonable chance to respond before asking to follow up.',
            explanation: 'Crossfire is a test of confidence and poise. Lay judges hate aggression and interruptions. Asking clean questions and letting them talk often exposes their logical gaps more than shouting does.'
          },
          {
            id: 'pf_q5',
            type: 'rebuttal_builder',
            instruction: 'Rank these question types in crossfire from MOST strategic to LEAST strategic:',
            prompt: 'Choose the question styles that force your opponent into concessions.',
            options: [
              'Leading & specific: "Since your card says emissions rose, doesn\'t that mean the treaty failed?"',
              'Open clarification: "Could you re-explain contention 2 for me?"',
              'Vague/unfocused: "What do you think about global warming in general?"'
            ],
            correctAnswer: [
              'Leading & specific: "Since your card says emissions rose, doesn\'t that mean the treaty failed?"',
              'Open clarification: "Could you re-explain contention 2 for me?"',
              'Vague/unfocused: "What do you think about global warming in general?"'
            ],
            explanation: 'Leading questions pin your opponent to specific facts. Clarifying questions waste your own time by letting them repeat their speech. Vague questions give them a platform to make new arguments.'
          },
          {
            id: 'pf_q6',
            type: 'multiple_choice',
            instruction: 'Understand Grand Crossfire.',
            prompt: 'Who participates in the "Grand Crossfire" in a Public Forum round?',
            options: [
              'Only the first speakers from each team',
              'Only the second speakers from each team',
              'All four debaters in the round simultaneously',
              'The debaters and the judge together'
            ],
            correctAnswer: 'All four debaters in the round simultaneously',
            explanation: 'Grand Crossfire occurs after the second speakers finish their rebuttals. It is a highly dynamic round where all four debaters interact, requiring excellent coordination with your partner.'
          }
        ]
      },
      {
        id: 'pf_mod3',
        title: 'Summary & Final Focus',
        description: 'How to collapse the round and win the ballot in the final minutes.',
        xpReward: 150,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'pf_q7',
            type: 'multiple_choice',
            instruction: 'Understand the "Golden Rule" of the Final Focus speech.',
            prompt: 'Which of the following is STRICTLY FORBIDDEN in the Final Focus speech?',
            options: [
              'Answering your opponent\'s arguments',
              'Introducing entirely new lines of argument or brand-new evidence',
              'Summarizing the key "voters" of the round',
              'Pointing out where your opponent dropped a point'
            ],
            correctAnswer: 'Introducing entirely new lines of argument or brand-new evidence',
            explanation: 'The Final Focus is the final minute of the debate. Introducing new claims or cards here is unfair because your opponent has literally zero speeches remaining to reply to them!'
          },
          {
            id: 'pf_q8',
            type: 'rebuttal_builder',
            instruction: 'Arrange these tasks in order of priority for a winning Final Focus speech:',
            prompt: 'How should you organize your final three minutes for the judge?',
            options: [
              'Weighing: Show why your remaining impacts are more critical than theirs (magnitude, risk).',
              'The Defense: Quickly reaffirm your own core case and address their remaining attacks.',
              'The Voters: Pinpoint 2 or 3 central clashes that you have won in the round.'
            ],
            correctAnswer: [
              'The Defense: Quickly reaffirm your own core case and address their remaining attacks.',
              'The Voters: Pinpoint 2 or 3 central clashes that you have won in the round.',
              'Weighing: Show why your remaining impacts are more critical than theirs (magnitude, risk).'
            ],
            explanation: 'First, secure your own house (defense). Then, point out where you won the battle (voters). Finally, close the deal by proving your wins outweigh theirs (weighing).'
          },
          {
            id: 'pf_q9',
            type: 'multiple_choice',
            instruction: 'Understand "Weighing" criteria.',
            prompt: 'In a debate, weighing by "Magnitude" means arguing that:',
            options: [
              'Your impact happens much sooner in time than theirs.',
              'Your impact causes a much larger, more severe scale of harm or benefit (e.g., affecting millions vs. dozens).',
              'Your impact is absolutely guaranteed to happen, whereas theirs is a guess.',
              'Your impact is backed by more expensive researchers.'
            ],
            correctAnswer: 'Your impact causes a much larger, more severe scale of harm or benefit (e.g., affecting millions vs. dozens).',
            explanation: 'Magnitude refers to the sheer size of the impact (extinction, poverty, illness). Weighing by magnitude tells the judge: "Even if both sides are right, our problem is vastly bigger and must be solved first."'
          }
        ]
      }
    ]
  },
  {
    format: 'lincoln_douglas',
    modules: [
      {
        id: 'ld_mod1',
        title: 'Values & Criteria Frameworks',
        description: 'Understand how to build the value/criterion framework that governs an LD case.',
        xpReward: 100,
        isUnlocked: true,
        isCompleted: false,
        questions: [
          {
            id: 'ld_q1',
            type: 'multiple_choice',
            instruction: 'Understand Value and Criterion.',
            prompt: 'In Lincoln-Douglas debate, what is the exact function of the "Value Criterion"?',
            options: [
              'It is the ultimate moral good that you want the judge to value above all else.',
              'It is the specific standard, rule, or mechanism used to measure and achieve your Core Value.',
              'It is a list of statistical evidence pieces backing up your contentions.',
              'It is the dictionary definition of the negative team.'
            ],
            correctAnswer: 'It is the specific standard, rule, or mechanism used to measure and achieve your Core Value.',
            explanation: 'If your Value is "Justice", your Value Criterion might be "Maximizing Utilitarianism" or "Protecting Rights". It tells the judge exactly *how* to measure who achieves Justice better.'
          },
          {
            id: 'ld_q2',
            type: 'rebuttal_builder',
            instruction: 'Construct a coherent LD value-criterion framework pair:',
            prompt: 'Match the ultimate moral objective (Value) with its practical measurement tool (Criterion).',
            options: [
              'Core Value: Societal Well-Being | Value Criterion: Minimizing structural violence.',
              'Core Value: Individual Liberty | Value Criterion: Strict protection of constitutional free speech.',
              'Core Value: Justice | Value Criterion: Rawlsian veil of ignorance.'
            ],
            correctAnswer: [
              'Core Value: Societal Well-Being | Value Criterion: Minimizing structural violence.',
              'Core Value: Individual Liberty | Value Criterion: Strict protection of constitutional free speech.',
              'Core Value: Justice | Value Criterion: Rawlsian veil of ignorance.'
            ],
            explanation: 'Each of these pairings is a philosophically sound framework! Societal Well-Being is measured by structural violence, Liberty by free speech, and Justice by John Rawls\' Fairness theory.'
          },
          {
            id: 'ld_q3',
            type: 'multiple_choice',
            instruction: 'Distinguish major ethical theories.',
            prompt: 'An LD debater argues that "Some actions, like lying or taking life, are morally wrong in themselves, regardless of whether they lead to good consequences." Which ethical framework is this?',
            options: [
              'Consequentialism / Utilitarianism',
              'Deontology (Kantian Ethics)',
              'Virtue Ethics',
              'Social Contract Theory'
            ],
            correctAnswer: 'Deontology (Kantian Ethics)',
            explanation: 'Deontology, popularized by Immanuel Kant, argues that morality is based on duty and rules. Certain actions are inherently right or wrong, regardless of their outcomes.'
          }
        ]
      },
      {
        id: 'ld_mod2',
        title: 'Philosophical Head-to-Head',
        description: 'Debating with Hobbes, Locke, Mill, and Rawls.',
        xpReward: 120,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'ld_q4',
            type: 'multiple_choice',
            instruction: 'Contrast Hobbes and Locke.',
            prompt: 'If the topic is "Resolved: The state should limit privacy to guarantee national security," which social contract theorist would argue that citizens must surrender absolute freedom to an all-powerful sovereign to escape a life that is "nasty, brutish, and short"?',
            options: [
              'John Locke',
              'Jean-Jacques Rousseau',
              'Thomas Hobbes',
              'John Stuart Mill'
            ],
            correctAnswer: 'Thomas Hobbes',
            explanation: 'Thomas Hobbes wrote "Leviathan" and believed that in the "state of nature," humans are in a constant state of war. Therefore, an authoritarian sovereign is necessary to maintain order and survival.'
          },
          {
            id: 'ld_q5',
            type: 'rebuttal_builder',
            instruction: 'Build a rebuttal against a Utilitarian framework ("the greatest good for the greatest number") from a Human Rights perspective:',
            prompt: 'Select the points in logical sequence to defeat utilitarianism.',
            options: [
              'Principle: Utilitarianism allows the oppression of minority groups if it benefits the majority.',
              'Example: A utilitarian framework would justify enslaving 1% of the population if it made the other 99% happy.',
              'Conclusion: Therefore, we must reject utilitarianism in favor of an absolute rights-protecting framework.'
            ],
            correctAnswer: [
              'Principle: Utilitarianism allows the oppression of minority groups if it benefits the majority.',
              'Example: A utilitarian framework would justify enslaving 1% of the population if it made the other 99% happy.',
              'Conclusion: Therefore, we must reject utilitarianism in favor of an absolute rights-protecting framework.'
            ],
            explanation: 'This is the classic "tyranny of the majority" refutation. It clearly states the philosophical gap, provides a vivid moral thought experiment, and concludes with why your framework must win.'
          },
          {
            id: 'ld_q6',
            type: 'multiple_choice',
            instruction: 'Define Rawls\' Veil of Ignorance.',
            prompt: 'John Rawls\' "Veil of Ignorance" suggests that when designing a fair society, we should make decisions:',
            options: [
              'By ignoring the evidence and trusting our gut instincts.',
              'Without knowing our own place in society (race, wealth, gender, or abilities).',
              'Under complete darkness to eliminate physical biases.',
              'By allowing only the smartest elites to write the rules.'
            ],
            correctAnswer: 'Without knowing our own place in society (race, wealth, gender, or abilities).',
            explanation: 'Rawls argues that if you don\'t know where you will end up in society, you will naturally build a system that protects and supports the most disadvantaged, ensuring true justice.'
          }
        ]
      },
      {
        id: 'ld_mod3',
        title: 'Rebuttals & Crystallization',
        description: 'How to manage the complex 1AR time squeeze and win.',
        xpReward: 150,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'ld_q7',
            type: 'multiple_choice',
            instruction: 'Analyze speech times in LD.',
            prompt: 'In LD, the first Affirmative Rebuttal (1AR) is notorious because the debater has to cover a 7-minute negative speech in only:',
            options: [
              '6 minutes',
              '4 minutes',
              '2 minutes',
              '3 minutes'
            ],
            correctAnswer: '4 minutes',
            explanation: 'The 1AR is one of the hardest speeches in all debate! You have only 4 minutes to answer 7 minutes of arguments. You must be incredibly concise, agruping arguments and focusing on major drops.'
          },
          {
            id: 'ld_q8',
            type: 'rebuttal_builder',
            instruction: 'Arrange these tasks to execute a tactical "1AR collapse" under heavy time pressure:',
            prompt: 'Prioritize your responses in the 1AR to maximize efficiency.',
            options: [
              '1. Win the Framework: Prove your Value/Criterion is the only correct standard for the round.',
              '2. Address the Turns: Dismantle any offensive turns they put on your case first.',
              '3. Group & Attack: Group their sub-arguments together and answer them with single, powerful logical responses.'
            ],
            correctAnswer: [
              '1. Win the Framework: Prove your Value/Criterion is the only correct standard for the round.',
              '2. Address the Turns: Dismantle any offensive turns they put on your case first.',
              '3. Group & Attack: Group their sub-arguments together and answer them with single, powerful logical responses.'
            ],
            explanation: 'Winning the framework is paramount because if the judge measures the round under your standard, many of the opponent\'s arguments become irrelevant. Addressing turns saves you from losing immediately.'
          },
          {
            id: 'ld_q9',
            type: 'multiple_choice',
            instruction: 'Identify "Kritiks" (K) in LD.',
            prompt: 'What is a "Kritik" (K) in modern Lincoln-Douglas debate?',
            options: [
              'A scorecard marking the debater\'s physical presentation style.',
              'An argument that challenges the fundamental social, linguistic, or political assumptions of the topic itself.',
              'A physical clock used by the judges.',
              'An attack criticizing the opponent\'s spelling on their slides.'
            ],
            correctAnswer: 'An argument that challenges the fundamental social, linguistic, or political assumptions of the topic itself.',
            explanation: 'A Kritik (or K) is a philosophical argument imported from policy debate. It argues that instead of debating policies, we must first address the systemic oppression, bias, or bad philosophies embedded in the resolution itself.'
          }
        ]
      }
    ]
  },
  {
    format: 'british_parliamentary',
    modules: [
      {
        id: 'bp_mod1',
        title: 'The Parliamentary Matrix',
        description: 'Learn the complex roles of the 4 teams and 8 speakers in British Parliamentary (BP) debate.',
        xpReward: 100,
        isUnlocked: true,
        isCompleted: false,
        questions: [
          {
            id: 'bp_q1',
            type: 'multiple_choice',
            instruction: 'Identify the teams in a BP round.',
            prompt: 'Which of the following describes the correct setup of teams in a standard British Parliamentary (BP) round?',
            options: [
              'One Affirmative team against one Negative team.',
              'Two Government teams and two Opposition teams (4 teams of 2, all competing independently).',
              'A Prime Minister debating a panel of 4 Opposition ministers.',
              'Three teams of three debating a neutral topic.'
            ],
            correctAnswer: 'Two Government teams and two Opposition teams (4 teams of 2, all competing independently).',
            explanation: 'In BP, you compete against everyone! There is the Opening Government (OG), Opening Opposition (OO), Closing Government (CG), and Closing Opposition (CO). You want to defeat both the opposition AND your fellow government/opposition team!'
          },
          {
            id: 'bp_q2',
            type: 'rebuttal_builder',
            instruction: 'Order the speeches in a standard BP round from first to last:',
            prompt: 'Track the flow of the parliamentary gavel across the four benches.',
            options: [
              'Prime Minister (Opening Government)',
              'Leader of Opposition (Opening Opposition)',
              'Government Member (Closing Government)',
              'Opposition Whip (Closing Opposition)'
            ],
            correctAnswer: [
              'Prime Minister (Opening Government)',
              'Leader of Opposition (Opening Opposition)',
              'Government Member (Closing Government)',
              'Opposition Whip (Closing Opposition)'
            ],
            explanation: 'The debate flows in an alternating diagonal: Prime Minister opens, Leader of Opposition replies, and eventually the Closing Government Member speaks, ending with the Opposition Whip closing the entire round.'
          },
          {
            id: 'bp_q3',
            type: 'multiple_choice',
            instruction: 'Understand Points of Information (POIs).',
            prompt: 'During which part of a BP speaker\'s speech is an opponent allowed to stand and offer a "Point of Information" (POI)?',
            options: [
              'At any second, including the absolute beginning and end of the speech.',
              'Only during the "unprotected" time (between the 1st and 6th minute of a 7-minute speech).',
              'Only when the speaker asks if there are any questions.',
              'Only after the speech is fully completed.'
            ],
            correctAnswer: 'Only during the "unprotected" time (between the 1st and 6th minute of a 7-minute speech).',
            explanation: 'The first and last minutes of a BP speech are "protected" time, allowing speakers to start and conclude without interruptions. In the middle 5 minutes, opponents can offer quick, sharp 15-second POIs.'
          }
        ]
      },
      {
        id: 'bp_mod2',
        title: 'Closing Benches & The Extension',
        description: 'How to make a unique contribution in the second half of the debate without stabbing your opening team in the back.',
        xpReward: 120,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'bp_q4',
            type: 'multiple_choice',
            instruction: 'Define "The Extension" in BP.',
            prompt: 'What is the role of the "Member" speaker on a Closing bench (Closing Government/Opposition)?',
            options: [
              'To repeat the exact same arguments as their opening team, but louder.',
              'To introduce a "Member Extension" — a brand new, unique argument or philosophical angle that the opening team missed.',
              'To challenge the opening team to a separate duel.',
              'To rewrite the entire motion of the debate.'
            ],
            correctAnswer: 'To introduce a "Member Extension" — a brand new, unique argument or philosophical angle that the opening team missed.',
            explanation: 'To win from the back half, you must add "new material" (the Extension). If you just repeat what Opening said, the judge will give all the credit to Opening and rank you below them.'
          },
          {
            id: 'bp_q5',
            type: 'rebuttal_builder',
            instruction: 'As Closing Government, how do you handle an Opening Government team that laid out a very weak, messy case?',
            prompt: 'Select the best strategic steps to separate yourself while staying on the government bench.',
            options: [
              '1. Acknowledge and Frame: Briefly validate their general direction, but establish a more robust, fundamental model.',
              '2. Introduce the Extension: Build a highly structured, deeper philosophical argument that runs independently of their weak points.',
              '3. Rebut Opposition: Heavily attack the Opposition\'s responses, proving your extension survives their arguments.'
            ],
            correctAnswer: [
              '1. Acknowledge and Frame: Briefly validate their general direction, but establish a more robust, fundamental model.',
              '2. Introduce the Extension: Build a highly structured, deeper philosophical argument that runs independently of their weak points.',
              '3. Rebut Opposition: Heavily attack the Opposition\'s responses, proving your extension survives their arguments.'
            ],
            explanation: 'Never "knife" (directly contradict) your opening team. Instead, acknowledge them politely, but construct a deeper, independent intellectual model (your extension) that makes their messy points obsolete.'
          },
          {
            id: 'bp_q6',
            type: 'multiple_choice',
            instruction: 'Understand "Knifing" rules.',
            prompt: 'What does "Knifing" mean in British Parliamentary debate, and why is it penalized?',
            options: [
              'Bringing physical weapons into the debate hall, violating safety codes.',
              'Directly contradicting the core model or arguments established by your sibling team on the same side of the bench.',
              'Attacking the judge\'s personal credentials.',
              'Speaking over your partner during their constructive speech.'
            ],
            correctAnswer: 'Directly contradicting the core model or arguments established by your sibling team on the same side of the bench.',
            explanation: 'Knifing is highly penalized. As Closing Government, you must defend the same basic motion and policy model as Opening Government. Contradicting them ruins the coherence of your side\'s bench.'
          }
        ]
      },
      {
        id: 'bp_mod3',
        title: 'The Whip Speech',
        description: 'Deliver the ultimate summary of the round and bias the judge to your bench.',
        xpReward: 150,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'bp_q7',
            type: 'multiple_choice',
            instruction: 'Understand the Whip speaker\'s role.',
            prompt: 'What is a critical restriction placed specifically on the Whip speakers (Government Whip and Opposition Whip)?',
            options: [
              'They are not allowed to rebut any closing speakers.',
              'They are strictly forbidden from introducing brand-new lines of argument.',
              'They must speak for exactly 5 minutes instead of 7.',
              'They are not allowed to look at their notes.'
            ],
            correctAnswer: 'They are strictly forbidden from introducing brand-new lines of argument.',
            explanation: 'The Whip is a pure summary and clash speech. Introducing brand-new arguments is illegal here because it is the very last speech on their side, meaning opponents have no voice left to refute them.'
          },
          {
            id: 'bp_q8',
            type: 'rebuttal_builder',
            instruction: 'Rank these actions in a Whip speech from MOST effective to LEAST effective:',
            prompt: 'Structure your Whip speech to lock in the victory.',
            options: [
              'Weighing Clash: "In the clash of rights, our extension is the only one that protects the vulnerable."',
              'Dismantling Opposition: Refuting Opening and Closing Opposition\'s central nodes.',
              'Recapping Opening: Spending 5 minutes summarizing what Opening Government said.'
            ],
            correctAnswer: [
              'Weighing Clash: "In the clash of rights, our extension is the only one that protects the vulnerable."',
              'Dismantling Opposition: Refuting Opening and Closing Opposition\'s central nodes.',
              'Recapping Opening: Spending 5 minutes summarizing what Opening Government said.'
            ],
            explanation: 'Your priority is proving your Closing bench extension won the round (Weighing Clash). Then, defeat your opponents (Dismantling). Spending too much time praising your Opening team just helps them beat you!'
          },
          {
            id: 'bp_q9',
            type: 'multiple_choice',
            instruction: 'Define "Fiat" in debate.',
            prompt: 'In academic debate, the concept of "Fiat" means that:',
            options: [
              'Debaters must prove that the government is highly likely to pass their proposed law next month.',
              'We assume for the sake of argument that the proposed policy *would* be enacted, allowing us to focus on whether it *should* be done.',
              'The affirmative must buy a foreign compact car to show environmental goodwill.',
              'The judge has the power to fire the Prime Minister of the country.'
            ],
            correctAnswer: 'We assume for the sake of argument that the proposed policy *would* be enacted, allowing us to focus on whether it *should* be done.',
            explanation: 'Fiat prevents debates from devolving into "Congress is too polarized to pass this, so we won\'t debate it." Fiat forces the debate to focus on the moral, social, and economic consequences of the policy.'
          }
        ]
      }
    ]
  },
  {
    format: 'world_schools',
    modules: [
      {
        id: 'ws_mod1',
        title: 'Style, Content, & Strategy',
        description: 'Understand the three pillars of World Schools debate grading.',
        xpReward: 100,
        isUnlocked: true,
        isCompleted: false,
        questions: [
          {
            id: 'ws_q1',
            type: 'multiple_choice',
            instruction: 'Distinguish the three grading criteria.',
            prompt: 'In World Schools Style, speakers are explicitly scored on three categories. What is the standard percentage allocation for these scores?',
            options: [
              'Content 40%, Style 40%, Strategy 20%',
              'Content 60%, Style 20%, Strategy 20%',
              'Content 33%, Style 33%, Strategy 33%',
              'Style 80%, Content 10%, Strategy 10%'
            ],
            correctAnswer: 'Content 40%, Style 40%, Strategy 20%',
            explanation: 'World Schools heavily values persuasive delivery! Content (the arguments) and Style (the presentation, voice, gestures) are equally weighted at 40%, while Strategy (time management, structure) makes up the remaining 20%.'
          },
          {
            id: 'ws_q2',
            type: 'rebuttal_builder',
            instruction: 'Which speaking styles are encouraged in World Schools?',
            prompt: 'Arrange these stylistic strategies from MOST highly scored to LEAST highly scored in WSD:',
            options: [
              'Conversational elegance: Modulating tone, using engaging metaphors, clear pacing.',
              'Aggressive, rapid reading: Flowing through 10 pages of cards as fast as possible.',
              'Muted presentation: Standing completely still, speaking in a flat, expressionless monotone.'
            ],
            correctAnswer: [
              'Conversational elegance: Modulating tone, using engaging metaphors, clear pacing.',
              'Aggressive, rapid reading: Flowing through 10 pages of cards as fast as possible.',
              'Muted presentation: Standing completely still, speaking in a flat, expressionless monotone.'
            ],
            explanation: 'World Schools is a highly polished rhetorical style. It rejects the rapid, hyper-technical "spreading" of Policy in favor of eloquent, highly structured, and engaging public advocacy.'
          },
          {
            id: 'ws_q3',
            type: 'multiple_choice',
            instruction: 'Identify speaker roles.',
            prompt: 'How many substantive (main) speakers are there on each team in a World Schools debate round?',
            options: [
              'Two speakers per team',
              'Three speakers per team',
              'Four speakers per team',
              'One speaker who does everything'
            ],
            correctAnswer: 'Three speakers per team',
            explanation: 'WSD is a 3-on-3 format. The first, second, and third speakers each deliver substantive speeches of 8 minutes, followed by a shorter "Reply Speech" delivered by either the first or second speaker.'
          }
        ]
      },
      {
        id: 'ws_mod2',
        title: 'The Art of the Reply Speech',
        description: 'Master the unique 4-minute "editorial" speech that acts as a partial recap of the entire debate.',
        xpReward: 120,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'ws_q4',
            type: 'multiple_choice',
            instruction: 'Understand Reply Speeches.',
            prompt: 'In World Schools, who delivers the Reply Speech, and when does it occur?',
            options: [
              'An external guest, after the judge has voted.',
              'The 1st or 2nd speaker, after all main substantive speeches are completed, starting with the Opposition.',
              'The 3rd speaker, immediately following their own main speech.',
              'The judge themselves, acting as an interactive debater.'
            ],
            correctAnswer: 'The 1st or 2nd speaker, after all main substantive speeches are completed, starting with the Opposition.',
            explanation: 'The Reply Speech is a unique 4-minute speech delivered by either the 1st or 2nd speaker. Crucially, the Opposition replies *first*, and the Proposition replies *last*, giving Prop the final word.'
          },
          {
            id: 'ws_q5',
            type: 'rebuttal_builder',
            instruction: 'Select the best metaphorical framework to deliver a winning World Schools Reply Speech:',
            prompt: 'Adopt the correct rhetorical stance for your reply.',
            options: [
              '"The Objective Editor": Speak as a biased journalist, comparing the two core visions of the world presented in the round.',
              '"The Gladiator": Spend your 4 minutes shouting and reiterating your worst punches.',
              '"The Stenographer": Read a list of every single card read in the round.'
            ],
            correctAnswer: [
              '"The Objective Editor": Speak as a biased journalist, comparing the two core visions of the world presented in the round.',
              '"The Gladiator": Spend your 4 minutes shouting and reiterating your worst punches.',
              '"The Stenographer": Read a list of every single card read in the round.'
            ],
            explanation: 'A great reply speech is often called an "objective-sounding, highly biased editorial." You step back from the mudslinging and explain, in broad thematic brushstrokes, why your world is safer and more ethical.'
          },
          {
            id: 'ws_q6',
            type: 'multiple_choice',
            instruction: 'Understand the Strategy score.',
            prompt: 'Under the "Strategy" score in World Schools, what would cause a speaker to lose points?',
            options: [
              'Wearing a mismatched suit or tie.',
              'Using all 8 minutes of their speech effectively while prioritizing responses based on significance.',
              'Completely ignoring a major, central argument made by the opponent (failing to engage).',
              'Speaking with an accent.'
            ],
            correctAnswer: 'Completely ignoring a major, central argument made by the opponent (failing to engage).',
            explanation: 'Strategy measures your prioritization and responses. Ignoring their central constructive contention is considered a massive strategic failure, proving you cannot engage with their core case.'
          }
        ]
      },
      {
        id: 'ws_mod3',
        title: 'Principles vs. Pragmatics',
        description: 'How to strike the perfect balance between moral arguments and practical consequences.',
        xpReward: 150,
        isUnlocked: false,
        isCompleted: false,
        questions: [
          {
            id: 'ws_q7',
            type: 'multiple_choice',
            instruction: 'Define Principled Arguments in WSD.',
            prompt: 'What makes a "Principled" argument distinct from a "Pragmatic" argument in World Schools?',
            options: [
              'It has more statistical charts in its appendix.',
              'It argues that an action is inherently moral, just, or a duty, regardless of whether it succeeds or fails practically.',
              'It is only allowed to be run by the Proposition team.',
              'It is easier to explain to children.'
            ],
            correctAnswer: 'It argues that an action is inherently moral, just, or a duty, regardless of whether it succeeds or fails practically.',
            explanation: 'A principled argument (e.g., "The state has an absolute duty to protect bodily autonomy") stands alone on moral grounds. Even if violating autonomy made the economy 50% richer, the principle argues it remains fundamentally unjust.'
          },
          {
            id: 'ws_q8',
            type: 'rebuttal_builder',
            instruction: 'Order the parts of a strong World Schools case contention that combines BOTH principles and pragmatics:',
            prompt: 'Organize your argument to win both the moral and practical debates.',
            options: [
              '1. The Principle: Establish the state\'s primary moral duty to provide equal education.',
              '2. The Pragmatic Link: Detail how funding public schools directly increases regional GDP and lowers crime.',
              '3. The Empirical Solvency: Cite a country (e.g., Finland) that successfully implemented this model and achieved these gains.'
            ],
            correctAnswer: [
              '1. The Principle: Establish the state\'s primary moral duty to provide equal education.',
              '2. The Pragmatic Link: Detail how funding public schools directly increases regional GDP and lowers crime.',
              '3. The Empirical Solvency: Cite a country (e.g., Finland) that successfully implemented this model and achieved these gains.'
            ],
            explanation: 'A dual-threat contention! By winning both the moral high ground (the state\'s duty) AND the practical benefit (GDP/crime gains backed by empirical evidence), your case becomes incredibly difficult to attack.'
          },
          {
            id: 'ws_q9',
            type: 'multiple_choice',
            instruction: 'Identify "Impromptu" resolutions.',
            prompt: 'In World Schools tournaments, what is an "Impromptu Round"?',
            options: [
              'A round where debaters can make up their own topic.',
              'A round where debaters receive the resolution and side only 1 hour before the debate, with zero internet or coaching allowed.',
              'A round where speakers are randomly interrupted by buzzer sounds.',
              'A round judged entirely by the audience in a theater.'
            ],
            correctAnswer: 'A round where debaters receive the resolution and side only 1 hour before the debate, with zero internet or coaching allowed.',
            explanation: 'Impromptu rounds are the ultimate test of debate purity. You have only 60 minutes to prepare a full 32-minute team case using only your pre-existing knowledge and a dictionary/almanac. No phones or coaches are permitted!'
          }
        ]
      }
    ]
  }
];
