import { DebateFormat, SkillLevel, DebateFormatCourse, LessonModule } from '../types';
import { COURSES } from './courses';
import { POLICY_BEGINNER_MODULES } from './policyBeginner';
import { POLICY_INTERMEDIATE_MODULES } from './policyIntermediate';

export interface ModuleInfo {
  title: string;
  description: string;
}

export const DYNAMIC_MODULE_DETAILS: Record<DebateFormat, Record<SkillLevel, ModuleInfo[]>> = {
  policy: {
    beginner: [
      {
        title: 'Intro to Stock Issues',
        description: 'Master the foundational elements of Policy: Inherency, Harms, Solvency, and Topicality.'
      },
      {
        title: 'Plan Construction 101',
        description: 'Learn how to write a clear, robust affirmative plan text that stands up to structural scrutiny.'
      },
      {
        title: 'Epistemic Modesty',
        description: 'Understand how to balance claims and admit evidential limits to gain rhetorical credibility.'
      }
    ],
    intermediate: [
      {
        title: 'Mastering Disadvantages',
        description: 'Explore the anatomy of a DA: Link, Uniqueness, Internal Link, and Catastrophic Impact.'
      },
      {
        title: 'Counterplans & Competition',
        description: 'Learn how to run negative counterplans and debate mutual exclusivity and permutations.'
      },
      {
        title: 'Topicality & Fair Play',
        description: 'Analyze definitions, standards, and voters to challenge plans outside the resolution.'
      }
    ],
    advanced: [
      {
        title: 'Kritik (K) Foundations',
        description: 'Examine systemic linguistic, philosophical, and social assumptions embedded in the topic.'
      },
      {
        title: 'Fiat & Meta-Weighing',
        description: 'Debate the theoretical bounds of "should vs would" and weigh structural impacts.'
      },
      {
        title: 'Kritik Alternatives',
        description: 'Construct actionable alternatives and engage with advanced critical philosophy (K) shells.'
      }
    ]
  },
  public_forum: {
    beginner: [
      {
        title: 'Lay Appeal & Presentation',
        description: 'Discover how to craft persuasive, clear arguments that resonate with everyday citizen judges.'
      },
      {
        title: 'PEEL Contention Method',
        description: 'Structure your constructive case using Point, Explanation, Evidence, and Link.'
      },
      {
        title: 'Avoiding Red Herrings',
        description: 'Learn to identify and bypass irrelevant distractions and basic logical fallacies.'
      }
    ],
    intermediate: [
      {
        title: 'The Crossfire Arena',
        description: 'Master the art of asking sharp, strategic questions and defending under cross-examination.'
      },
      {
        title: 'Grand Crossfire Strategy',
        description: 'Coordinate with your partner to control the narrative when all four debaters interact.'
      },
      {
        title: 'Summary Speeches & Clashes',
        description: 'Group arguments effectively, address drops, and filter the debate down to core clashes.'
      }
    ],
    advanced: [
      {
        title: 'Final Focus Collapsing',
        description: 'Narrow down the round in the final minutes to the definitive reasons why you win.'
      },
      {
        title: 'Advanced Impact Weighing',
        description: 'Weigh competing arguments using the parameters of Magnitude, Probability, and Time Frame.'
      },
      {
        title: 'Line-by-Line Defense Shells',
        description: 'Deploy advanced defensive grouping and turn your opponent\'s core links against them.'
      }
    ]
  },
  lincoln_douglas: {
    beginner: [
      {
        title: 'Values & Criteria Framework',
        description: 'Learn to anchor your case on a core Value and establish a Criterion to measure it.'
      },
      {
        title: 'Utilitarianism Foundations',
        description: 'Study the ethics of consequentialism and maximizing the greatest good for the greatest number.'
      },
      {
        title: 'Deontology & Kantian Duty',
        description: 'Explore rule-based ethics, moral duties, and categorical imperatives.'
      }
    ],
    intermediate: [
      {
        title: 'Social Contract Battles',
        description: 'Contrast Thomas Hobbes and John Locke on individual liberty versus state security.'
      },
      {
        title: 'John Rawls\' Justice Theory',
        description: 'Apply the Veil of Ignorance to construct fair, inclusive societal systems.'
      },
      {
        title: 'The 1AR Time Squeeze',
        description: 'Master time allocation to reply to a 7-minute negative speech in just 4 minutes.'
      }
    ],
    advanced: [
      {
        title: 'Philosophical Kritiks (K)',
        description: 'Deploy post-modern critiques, biopolitics, and structuralist arguments in LD.'
      },
      {
        title: 'Meta-Ethics & Frameworks',
        description: 'Debate high-level metrics of morality and critique opponent\'s value systems.'
      },
      {
        title: '2AR / 2NR Crystallization',
        description: 'Sum up the round with ultimate clarity, isolating key voter issues and framework wins.'
      }
    ]
  },
  british_parliamentary: {
    beginner: [
      {
        title: 'The Parliamentary Matrix',
        description: 'Understand the roles of the 4 teams and 8 speakers competing in a single round.'
      },
      {
        title: 'Constructive Opening Benches',
        description: 'Set up the Government model or establish a clean Opposition counter-stance.'
      },
      {
        title: 'POI Etiquette & Rules',
        description: 'Learn when and how to offer, accept, or decline Points of Information.'
      }
    ],
    intermediate: [
      {
        title: 'The Member Extension',
        description: 'Master the art of adding new, unique material on the Closing benches.'
      },
      {
        title: 'Avoiding Knifing Traps',
        description: 'Differentiate your Closing case without contradicting your Opening team.'
      },
      {
        title: 'Diagonal Benchmark Weighing',
        description: 'Compare Closing Government directly with Opening Opposition to secure high rankings.'
      }
    ],
    advanced: [
      {
        title: 'The Whip Summary Mastery',
        description: 'Summarize the entire 8-person debate and bias the judge to your bench\'s contribution.'
      },
      {
        title: 'Debating Fiat & Feasibility',
        description: 'Analyze policy should vs would arguments under BP rules.'
      },
      {
        title: 'Comparative Benchmarking',
        description: 'Weigh multi-team clashes and synthesize voters to secure a first-place rank.'
      }
    ]
  },
  world_schools: {
    beginner: [
      {
        title: 'Style, Content, & Strategy',
        description: 'Understand the three key pillars that govern World Schools grading criteria.'
      },
      {
        title: 'WSD Speaker Roles',
        description: 'Map the duties of the 1st, 2nd, and 3rd substantive speakers.'
      },
      {
        title: 'Rhetorical Eloquence',
        description: 'Adopt clear, persuasive pacing, engaging metaphors, and conversational delivery.'
      }
    ],
    intermediate: [
      {
        title: 'The 4-Minute Reply Speech',
        description: 'Structure the reply speech as a biased editorial comparing both world visions.'
      },
      {
        title: 'WSD Points of Information',
        description: 'Offer dynamic, well-timed POIs that disrupt the opponent\'s flow.'
      },
      {
        title: 'Strategic Time Allocation',
        description: 'Learn to allocate time efficiently to arguments that carry the highest strategic value.'
      }
    ],
    advanced: [
      {
        title: 'Principles vs Pragmatics',
        description: 'Strike the perfect balance between moral duties and empirical consequences.'
      },
      {
        title: 'Impromptu Rounds Under Pressure',
        description: 'Learn how to prepare a full, winning case in just 1 hour with zero internet.'
      },
      {
        title: 'Advanced Global Strategy',
        description: 'Synthesize multi-layered clashes and track complex tracking metrics.'
      }
    ]
  }
};

export const DYNAMIC_COURSE_DESCRIPTIONS: Record<DebateFormat, Record<SkillLevel, string>> = {
  policy: {
    beginner: 'Learn U.S. high-school Policy (CX) Debate from the round map to a complete mini-round: arguments, the 1AC, evidence, flowing, cross-examination, negative strategy, and final rebuttals.',
    intermediate: 'Turn fundamentals into round strategy: organize every speech, extend complete disadvantages, test counterplans, debate topicality, compare evidence, and collapse to a ballot-ready endgame.',
    advanced: 'Excel at elite-level Policy. Formulate advanced kritik (K) critiques, debate complex fiat theory, and master alternative action frameworks.'
  },
  public_forum: {
    beginner: 'Introduction to Public Forum. Learn how to draft persuasive constructives with PEEL and speak with high lay-appeal to non-technical judges.',
    intermediate: 'Sharpen your Public Forum skills. Master active questioning in Crossfire, coordinate partner strategy, and write winning summary speeches.',
    advanced: 'Dominate advanced Public Forum. Narrow the round down to decisive voting issues in the Final Focus and weigh competing impacts with probability and magnitude.'
  },
  lincoln_douglas: {
    beginner: 'Introduction to Lincoln-Douglas. Learn to establish your value-criterion framework and study deontological and utilitarian ethics.',
    intermediate: 'Intermediate Lincoln-Douglas. Contrast Hobbes and Locke on social contracts, apply Rawls\' Veil of Ignorance, and survive the 1AR time squeeze.',
    advanced: 'Advanced Lincoln-Douglas. Analyze post-modern kritiks, debate meta-ethics, and master final 2AR/2NR crystallization voting issue logic.'
  },
  british_parliamentary: {
    beginner: 'Welcome to British Parliamentary. Master the 4-team matrix, POI rules, and constructive opening speech mechanics across all benches.',
    intermediate: 'Intermediate British Parliamentary. Learn closing half member extensions, avoid knifing traps, and weigh diagonal teams.',
    advanced: 'Advanced British Parliamentary. Deliver masterclass Whip summaries, debate advanced fiat rules, and benchmark comparative team contributions.'
  },
  world_schools: {
    beginner: 'Introduction to World Schools. Learn style, content, and strategy pillars, speaker roles, and conversational eloquence for international tournaments.',
    intermediate: 'Intermediate World Schools. Deliver persuasive 4-minute reply speeches, manage Points of Information under pressure, and optimize strategy scoring.',
    advanced: 'Advanced World Schools. Weigh principles vs pragmatics, prep complex impromptu motions in 1 hour, and track multi-layer debate clashes.'
  }
};

export function getCourseDescription(format: DebateFormat, level: SkillLevel): string {
  return DYNAMIC_COURSE_DESCRIPTIONS[format]?.[level] || 'Custom Rhetorica debate training path.';
}

export function getCourseForFormatAndLevel(format: DebateFormat, level: SkillLevel): DebateFormatCourse {
  const baseCourse = COURSES.find(c => c.format === format) || COURSES[0];
  
  if (format === 'policy' && level === 'beginner') {
    return {
      ...baseCourse,
      modules: POLICY_BEGINNER_MODULES
    };
  }

  if (format === 'policy' && level === 'intermediate') {
    return {
      ...baseCourse,
      modules: POLICY_INTERMEDIATE_MODULES
    };
  }
  
  // Create copies of base modules with titles & descriptions adjusted according to the level
  const customModules = baseCourse.modules.map((mod, index) => {
    const details = DYNAMIC_MODULE_DETAILS[format]?.[level]?.[index] || {
      title: mod.title,
      description: mod.description
    };
    return {
      ...mod,
      // Beginner keeps the original curriculum IDs for existing progress.
      // Higher levels receive distinct IDs so switching difficulty never
      // inherits completion from a different course.
      id: level === 'beginner'
        ? mod.id
        : `${mod.id.replace(/_mod\d+$/, '')}_${level === 'intermediate' ? 'int' : 'adv'}_mod${index + 1}`,
      title: details.title,
      description: details.description
    };
  });

  return {
    ...baseCourse,
    modules: customModules
  };
}
