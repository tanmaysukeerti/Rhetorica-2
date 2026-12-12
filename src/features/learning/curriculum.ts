import type { Skill, Task, TrackId } from './model.ts';
import { DIAGNOSTIC_TASKS } from './diagnostic.ts';
import { EVERYDAY_TASKS, EVERYDAY_UNITS } from './goals.ts';
import type { LearnerGoal } from './model.ts';

export const TRACKS: Record<TrackId, { name: string; description: string; outcome: string; skills: Skill[] }> = {
  foundations: { name: 'Foundations', description: 'Make a point. Give a reason. Make it matter.', outcome: 'A structured 60-second argument with a supported reason and relevant example.', skills: ['reasoning', 'organization', 'evidence', 'listening'] },
  debate: { name: 'Debate Basics', description: 'Understand the other side. Build a better response.', outcome: 'A short rebuttal that addresses the actual argument and compares both sides.', skills: ['reasoning', 'listening', 'rebuttal', 'comparison', 'evidence', 'organization'] },
  mun: { name: 'Model UN', description: 'Represent a country. Negotiate a workable proposal.', outcome: 'A country-consistent opening speech and a concrete, negotiated proposal.', skills: ['reasoning', 'evidence', 'organization', 'countryPosition', 'negotiation', 'listening'] },
  articulation: { name: 'Articulation', description: 'Turn what you mean into something others can follow.', outcome: 'An organized, understandable spoken answer within a clear time limit.', skills: ['organization', 'reasoning', 'clarity', 'pacing'] },
};

function task(id: string, track: TrackId, title: string, skill: Skill, prerequisites: Skill[], objective: string, brief: string, prompts: Task['prompts'], example: string, criteria: Task['criteria'], practiceMinutes = 30): Task {
  return { id, track, title, skill, prerequisites, objective, brief, prompts, example, criteria, practiceMinutes, reviewStatus: 'draft' };
}

export const CURRICULUM: Task[] = [
  task('foundation-reason', 'foundations', 'Give your claim a reason', 'reasoning', [], 'Connect a clear claim to a reason and a relevant example.', 'A claim tells us what you think. A reason explains why. An example makes the connection concrete.', [
    '“Our school should add a quiet lunch space because it is a good idea.” Identify what is missing, then repair the argument with a reason and example.',
    'Should a school library stay open after lessons? Give a position, explain how it helps or harms students, and provide an example.',
    'Should students have a weekly independent-study period? Give a claim, a causal reason, and an example. Explain how the example supports the claim.',
  ], 'A quiet lunch space would give students who find the cafeteria overwhelming a calmer break. For example, a supervised classroom could let them eat and return to lessons ready to concentrate. This supports offering a choice, not requiring everyone to eat quietly.', ['States a specific position', 'Explains why the reason supports the position', 'Connects a relevant example to the reason']),
  task('foundation-structure', 'foundations', 'Build an answer people can follow', 'organization', [], 'Present a point, explanation, example, and short conclusion.', 'Lead with your answer. Explain one reason. Add an example. Close by linking back to the question.', [
    'Explain whether group projects should include an individual reflection. Use a point, reason, example, and conclusion.',
    'Explain to a new student how to prepare for a class discussion in three clear steps.',
    'Explain whether a school should run a repair club. Make your answer understandable without assuming the listener knows the idea.',
  ], 'I would include a short reflection. It helps teachers distinguish group output from individual learning. A student could describe one decision they changed after feedback. The reflection should support the group project, not replace it.', ['Answers the question early', 'Puts ideas in a logical sequence', 'Ends with a relevant conclusion']),
  task('foundation-evidence', 'foundations', 'Ask what the evidence really shows', 'evidence', ['reasoning'], 'Compare source quality and identify a limitation without inventing facts.', 'These are fictional practice sources, not real research. Judge method and relevance, not just the headline.', [
    'Source A: 8 volunteers say later school starts helped them sleep. Source B: a survey of 600 students across 12 schools finds an association with sleep, but does not control for travel time. Which better supports a cautious claim, and what can neither prove?',
    'Source A: a seller says its study app doubles grades, without methods. Source B: a teacher compares two classes but lets students choose the app. Compare credibility and explain one remaining limitation.',
    'Source A: one library visitor disliked extended hours. Source B: four libraries report increased evening attendance but no learning outcomes. What claim is supported, and what is not?',
  ], 'B offers broader evidence about an association, but self-reported sleep and travel differences could affect the result. Neither source proves that changing start time alone caused better sleep.', ['Compares methods and relevance', 'Identifies a concrete limitation', 'Keeps the conclusion within the evidence']),
  task('foundation-listen', 'foundations', 'Show you heard the other side', 'listening', [], 'Summarize the strongest relevant point before responding.', 'Read the statement as an opponent’s contribution. Represent it fairly before disagreeing. This task assesses response to supplied content, not auditory comprehension.', [
    'Opponent: “Group homework can be unfair because students with limited internet access cannot contribute equally.” Summarize the concern fairly, then respond with a practical adjustment.',
    'Opponent: “A later school start may help sleep, but it can make transport and family schedules harder.” Summarize both parts, then answer the scheduling concern.',
    'Opponent: “Repair clubs are useful, but tools and supervision cost money.” Summarize the argument, then offer a response that addresses cost.',
  ], 'Your concern is unequal access, not opposition to cooperation. We could give groups supervised school time and offline materials so participation does not depend on home internet.', ['Accurately represents the opponent', 'Avoids substituting a weaker claim', 'Responds to the stated concern']),
  task('debate-rebut', 'debate', 'Answer the argument, not the topic', 'rebuttal', ['reasoning', 'listening'], 'Identify a specific weakness, explain it, and state its consequence.', 'A rebuttal needs a target. Identify the claim or link you challenge and explain why the weakness matters.', [
    'Opponent: “Ban every group project because one team in my class divided the work unfairly.” Give a focused rebuttal and one question that tests the argument.',
    'Opponent: “One student disliked a quiet lunch room, so no student would benefit.” Challenge the reasoning without dismissing the student’s experience.',
    'Opponent: “Library visits rose after we bought new chairs, so the chairs definitely caused the increase.” Give an alternative explanation and explain why it matters.',
  ], 'One unfair team shows a risk, not that every group project fails. Assigned roles and individual reflections could address that risk. How many teams had the same problem, and did you compare projects with clear roles?', ['Targets a specific claim or inference', 'Explains the weakness rather than naming a label', 'Explains its consequence for the decision']),
  task('debate-weigh', 'debate', 'Explain which consideration matters more', 'comparison', ['reasoning', 'rebuttal'], 'Compare competing consequences with warranted probability and scope.', 'Do not just repeat your side. Compare who is affected, how likely each consequence is, and whether a safeguard changes the choice.', [
    'A quiet lunch room may help a small group concentrate; it also requires a supervisor who could run another club. Give a balanced closing that explains your decision and a condition that could change it.',
    'A repair club uses a modest equipment budget and might reduce waste, but attendance is uncertain. Compare benefits and opportunity costs without inventing statistics.',
    'Extended library hours help students without home study space but increase staffing costs. Compare the two considerations and propose a bounded trial.',
  ], 'I favor a one-term trial because access to a calm break may have a substantial benefit for students with no alternative. But if staffing removes a heavily used support service, that cost may outweigh the benefit. Track attendance and revise the schedule.', ['Compares both sides directly', 'Justifies a comparison rather than asserting importance', 'Acknowledges uncertainty or a reversal condition'], 40),
  task('mun-position', 'mun', 'Speak for your country', 'countryPosition', ['reasoning', 'evidence'], 'Connect a proposal to the supplied country’s interests and constraints.', 'Fictional training country brief: Lydora is a coastal lower-income state. Its priorities are flood resilience and affordable infrastructure. It supports voluntary technical cooperation, cannot fund large grants abroad, and opposes mandatory external control of domestic budgets. Use only this brief; do not invent national policy.', [
    'Give a 60-second opening statement for Lydora on flood resilience. State a priority, propose a feasible action, and explain how it fits the country brief.',
    'Another delegate proposes mandatory foreign audits of all flood budgets. Explain Lydora’s concern and propose a cooperative alternative consistent with the brief.',
    'Draft a short position statement on regional early-warning systems. Include Lydora’s interest, a concrete action, and a funding limitation.',
  ], 'Lydora supports regional flood-warning cooperation because warnings protect coastal communities without requiring costly construction everywhere. We propose voluntary technical training and shared alerts, with support from willing partners rather than mandatory external control of budgets.', ['Uses the supplied national interests', 'Proposes a concrete, feasible action', 'Respects the stated constraints'], 45),
  task('mun-negotiate', 'mun', 'Turn disagreement into a proposal', 'negotiation', ['countryPosition', 'listening'], 'Offer a concrete compromise while preserving a stated red line.', 'Continue as Lydora using the country brief from the position exercise. Committee procedures vary; these exercises teach transferable negotiation, not universal rules of procedure.', [
    'A partner will fund flood-warning equipment only with public annual reporting. Lydora opposes external control, not transparency. Make a concrete counteroffer, name what you accept, and ask one clarifying question.',
    'Two delegations disagree about compulsory contributions to a regional flood fund. Propose voluntary cooperation with a specific shared action and a review mechanism.',
    'Draft a short operative proposal naming who will run a voluntary warning pilot, what it will do, how it may be funded, and how results will be reviewed. Do not promise money Lydora does not have.',
  ], 'We can support public annual summaries prepared by participating national agencies, with voluntary technical review. We cannot accept outside control of spending decisions. Would reporting on equipment uptime and training completion meet your accountability needs?', ['Recognizes the other delegation’s interest', 'Offers a specific implementable compromise', 'Preserves the country’s red line and checks agreement'], 45),
  task('articulation-organize', 'articulation', 'Say the main thing first', 'organization', [], 'Replace a wandering answer with a short, logically ordered explanation.', 'Clear expression begins with a clear message. Text can show organization, but cannot establish vocal clarity or pacing.', [
    'Rewrite this as a concise answer: “Well there are books and people go there and after school sometimes there is nowhere and I guess the library could be open because homework.” Lead with the recommendation, explain why, and finish clearly.',
    'Explain what a school repair club is to someone who has never heard of one. Give the main idea, one example, and why it matters.',
    'A listener asks why you changed your mind about group projects. Give a direct answer, describe the reason, and finish without repeating yourself.',
  ], 'The library should stay open for one hour after school. It would give students without a quiet space somewhere to complete homework. A small trial would show whether enough students use it.', ['States the main message early', 'Uses concrete language and a clear sequence', 'Removes irrelevant repetition']),
  task('articulation-reason', 'articulation', 'Make an unfamiliar idea clear', 'reasoning', ['organization'], 'Explain an idea using an accurate example and a limitation.', 'An explanation is stronger when a listener can apply it. Define the idea in everyday language, illustrate it, and name where the example stops helping.', [
    'Explain “opportunity cost” to a younger student using a school-budget example. Include what your example does not tell us.',
    'Explain why two things happening together does not necessarily mean one caused the other. Use a simple example without invented research.',
    'Explain the difference between a reason and an example, then demonstrate it with one school-related argument.',
  ], 'Opportunity cost is what we give up by choosing something else. If the same budget can buy repair tools or art supplies, choosing tools means forgoing those supplies. That does not tell us which choice is better; we must still compare their benefits.', ['Explains the idea accurately', 'Uses a relevant concrete example', 'States a useful limitation']),
];

export function tasksFor(track: TrackId): Task[] {
  return [...CURRICULUM.filter(t => t.track === 'foundations'), ...CURRICULUM.filter(t => t.track === track && track !== 'foundations')];
}
export function getTask(id: string): Task {
  const value = [...CURRICULUM, ...DIAGNOSTIC_TASKS, ...EVERYDAY_TASKS].find(t => t.id === id);
  if (!value) throw new Error('Unknown curriculum task.');
  return value;
}
export const promptFor = (task: Task, variant: number) => task.prompts[variant % task.prompts.length];
export const tasksForGoal = (goal: LearnerGoal) => goal.goalId ? EVERYDAY_UNITS.filter(t => t.goalId === goal.goalId) : tasksFor(goal.track);
