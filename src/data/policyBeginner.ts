import { LessonModule } from '../types';

export const POLICY_BEGINNER_MODULES: LessonModule[] = [
  {
    id: 'policy_mod1',
    title: 'Constructing the Plan',
    description: 'Learn how to outline a policy plan, prove inherency, and demonstrate solvency.',
    xpReward: 100,
    isUnlocked: true,
    isCompleted: false,
    questions: [
      {
        id: 'pol_beg_q1',
        type: 'multiple_choice',
        instruction: 'What is a Policy Plan?',
        context: 'In Policy Debate, the Affirmative team acts like the government. They must propose a specific, actionable plan to change a current policy or law.',
        coachHint: 'Think like a policymaker! What is the concrete, actionable change being proposed here?',
        prompt: 'The Affirmative team proposes: "The US Federal Government should significantly increase its domestic solar energy production." What is this text called in a debate?',
        options: [
          'The Advantage',
          'The Plan',
          'The Resolution',
          'The Solvency'
        ],
        correctAnswer: 'The Plan',
        explanation: 'The "Plan" is the specific policy action or mandate proposed by the Affirmative to solve a real-world problem.'
      },
      {
        id: 'pol_beg_q2',
        type: 'multiple_choice',
        instruction: 'Inherency (The Barrier)',
        context: '"Inherency" means the problem is built into the current system. You have to prove that the problem won\'t fix itself and that a new law is absolutely necessary to remove the barrier.',
        coachHint: 'Look for what is blocking the solution in the current status quo.',
        prompt: 'If ocean pollution is getting worse because there is currently no federal law banning single-use plastics, what kind of inherency is this?',
        options: [
          'Structural Inherency',
          'Attitudinal Inherency',
          'Existential Inherency',
          'Solvency Barrier'
        ],
        correctAnswer: 'Structural Inherency',
        explanation: 'Structural inherency means an actual law, code, or formal mechanism is physically missing or preventing the problem from being solved.'
      },
      {
        id: 'pol_beg_q3',
        type: 'multiple_choice',
        instruction: 'Solvency (The Proof)',
        context: 'It isn\'t enough to have a good plan; you must prove your plan actually works. "Solvency" is the evidence or logical proof showing your policy will successfully eliminate the harms you complained about.',
        coachHint: 'Where is the data or mechanism proving this plan actually succeeds?',
        prompt: 'The Affirmative presents a plan to fund carbon-capture technology. They quote a Stanford study proving this technology removes 90% of local factory emissions. This study serves as their:',
        options: [
          'Harm',
          'Inherency',
          'Solvency',
          'Topicality'
        ],
        correctAnswer: 'Solvency',
        explanation: 'Solvency is the proof, mechanism, or expert data showing that your proposed plan will successfully solve the problem.'
      },
      {
        id: 'pol_beg_q4',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Identification',
        prompt: 'Which stock issue focuses entirely on the current, ongoing harms/problems in the world?',
        options: [
          'Harms',
          'Inherency',
          'Solvency',
          'Topicality'
        ],
        correctAnswer: 'Harms',
        explanation: 'Harms are the current, ongoing problems in the status quo.'
      },
      {
        id: 'pol_beg_q5',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Application',
        prompt: 'If the opponent argues "The government is already passing a bill next month to fix this," which stock issue are they attacking?',
        options: [
          'Harms',
          'Inherency',
          'Solvency',
          'Topicality'
        ],
        correctAnswer: 'Inherency',
        explanation: 'Inherency argues that the problem won\'t fix itself. If a bill is already passing, the barrier is gone (i.e. it is not inherent).'
      },
      {
        id: 'pol_beg_q6',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Logic',
        prompt: 'True or False: An Affirmative plan can win a debate even if it fails to solve any of its stated advantages.',
        options: [
          'True',
          'False'
        ],
        correctAnswer: 'False',
        explanation: 'Without solvency (solving the advantages), the Affirmative plan has no reason to be adopted over the status quo.'
      },
      {
        id: 'pol_beg_q7',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Scenario',
        prompt: 'Your plan builds new high-speed rail lines. Your evidence shows this will reduce highway traffic congestion. Traffic reduction is your plan\'s...?',
        options: [
          'Advantage / Solvency benefit',
          'Inherency',
          'Link',
          'Topicality'
        ],
        correctAnswer: 'Advantage / Solvency benefit',
        explanation: 'Traffic reduction is a positive outcome (Advantage) provided by the Solvency mechanism of the plan.'
      },
      {
        id: 'pol_beg_q8',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Jargon Check',
        prompt: 'If a plan does not fit under the specific topic dictated by the tournament resolution, it lacks...?',
        options: [
          'Harms',
          'Inherency',
          'Solvency',
          'Topicality'
        ],
        correctAnswer: 'Topicality',
        explanation: 'Topicality determines whether the plan falls within the bounds of the specific resolution.'
      }
    ]
  },
  {
    id: 'policy_mod2',
    title: 'Mastering Disadvantages',
    description: 'Learn how to run and defend against negative disadvantages (unintended consequences).',
    xpReward: 120,
    isUnlocked: false,
    isCompleted: false,
    questions: [
      {
        id: 'pol_beg_q9',
        type: 'multiple_choice',
        instruction: 'What is a Disadvantage (DA)?',
        context: 'The Negative team\'s job is to say, "Sure, the Affirmative plan sounds nice, but it will cause horrible, unintended side effects that outweigh any good it does." This argument is called a Disadvantage (DA).',
        coachHint: 'Focus on the negative side effects or causal disasters of the plan.',
        prompt: 'A Disadvantage (DA) is primarily designed to prove which of the following?',
        options: [
          'The plan is illegal',
          'The plan causes worse problems than it solves',
          'The plan is too cheap to execute',
          'The Affirmative team ran out of speech time'
        ],
        correctAnswer: 'The plan causes worse problems than it solves',
        explanation: 'A DA is an offensive argument showing that the negative consequences of the plan outweigh its benefits.'
      },
      {
        id: 'pol_beg_q10',
        type: 'multiple_choice',
        instruction: 'Uniqueness (The Status Quo)',
        context: '"Uniqueness" means things are perfectly fine right now before the plan happens. You must prove the disaster isn\'t already happening on its own. The plan must be the specific spark that ruins everything.',
        coachHint: 'What is the baseline description of the world before the plan disrupts it?',
        prompt: 'The Negative argues: "The US economy is currently stable and growing steadily." Which part of their Disadvantage is this?',
        options: [
          'The Link',
          'The Internal Link',
          'The Uniqueness',
          'The Impact'
        ],
        correctAnswer: 'The Uniqueness',
        explanation: 'Uniqueness establishes a baseline of the current world, proving the disaster is not happening yet.'
      },
      {
        id: 'pol_beg_q11',
        type: 'multiple_choice',
        instruction: 'The Link & Impact',
        context: 'The "Link" explains exactly how the Affirmative plan triggers the problem. The "Impact" is the ultimate final disaster (economic collapse, poverty, war) caused at the end of the chain reaction.',
        coachHint: 'Look for the final, catastrophic endgame scenario.',
        prompt: 'The Negative argues: "Building the Affirmative\'s high-speed rail requires massive government spending, which will completely bankrupt the federal treasury and trigger a global depression." In this chain, "global depression" is the:',
        options: [
          'Link',
          'Uniqueness',
          'Internal Link',
          'Impact'
        ],
        correctAnswer: 'Impact',
        explanation: 'The Impact is the final, worst-case catastrophic result at the end of a Disadvantage chain.'
      },
      {
        id: 'pol_beg_q12',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Structure',
        prompt: 'What are the three core structural components required to run a valid Disadvantage?',
        options: [
          'Uniqueness, Link, Impact',
          'Harms, Inherency, Solvency',
          'Definition, Violation, Standards',
          'Point, Explanation, Evidence'
        ],
        correctAnswer: 'Uniqueness, Link, Impact',
        explanation: 'A DA must have Uniqueness (the status quo is fine), a Link (the plan ruins it), and an Impact (the resulting disaster).'
      },
      {
        id: 'pol_beg_q13',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Scenario',
        prompt: 'If economic collapse is already happening right now before the plan is passed, the Negative\'s DA is said to be...?',
        options: [
          'Non-unique',
          'No Link',
          'Turned',
          'Topical'
        ],
        correctAnswer: 'Non-unique',
        explanation: 'If the impact is already happening in the status quo, the DA is "non-unique" because the plan isn\'t the unique cause of the problem.'
      },
      {
        id: 'pol_beg_q14',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Logic',
        prompt: 'If the Affirmative plan bans coal, and the Negative argues "Banning coal causes massive electricity blackouts," this causal connection is the...?',
        options: [
          'Link',
          'Uniqueness',
          'Impact',
          'Solvency'
        ],
        correctAnswer: 'Link',
        explanation: 'The causal connection between the Affirmative action (banning coal) and the negative outcome is the Link.'
      },
      {
        id: 'pol_beg_q15',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Analysis',
        prompt: 'To defeat a DA, the Affirmative must prove either No Link, Turn the Impact, or that the DA is...?',
        options: [
          'Non-unique',
          'Inherent',
          'A Solvency Deficit',
          'A Counterplan'
        ],
        correctAnswer: 'Non-unique',
        explanation: 'If the DA is non-unique (the disaster will happen anyway), the Affirmative plan cannot be uniquely blamed for it.'
      },
      {
        id: 'pol_beg_q16',
        type: 'multiple_choice',
        instruction: 'Gatekeeper Test: Weighing',
        prompt: 'The final debate calculus usually compares the Affirmative\'s Advantages against the Negative\'s...?',
        options: [
          'Disadvantages / Impacts',
          'Harms',
          'Inherency',
          'Definitions'
        ],
        correctAnswer: 'Disadvantages / Impacts',
        explanation: 'At the end of a policy debate, judges weigh the benefits (Advantages) against the harms (Disadvantages/Impacts).'
      }
    ]
  }
];
