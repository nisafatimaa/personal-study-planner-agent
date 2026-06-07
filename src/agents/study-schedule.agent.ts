import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';
import type { StudyPlanDay } from '../data/study-fixtures';

@Agent({
  name: 'StudyScheduleAgent',
  description: 'Creates realistic daily study plans with review checkpoints and balanced workload.',
  systemPrompt:
    'You are a study schedule specialist. Create realistic plans with active recall, spaced review, breaks, and final exam review.',
  maxSteps: 5,
  temperature: 0,
})
@Service()
export class StudyScheduleAgent {
  @Tool({
    name: 'createStudySchedule',
    description: 'Create a day-by-day study schedule from exam constraints and weak topics.',
    parameters: [
      {
        name: 'exam',
        type: 'string',
        description: 'Exam subject',
        required: true,
      },
      {
        name: 'daysUntilExam',
        type: 'number',
        description: 'Number of days until the exam',
        required: true,
      },
      {
        name: 'minutesPerDay',
        type: 'number',
        description: 'Available study minutes per day',
        required: true,
      },
      {
        name: 'weakTopics',
        type: 'array',
        description: 'Weak topics to prioritize',
        required: true,
      },
    ],
  })
  async createStudySchedule(input: {
    exam: string;
    daysUntilExam: number;
    minutesPerDay: number;
    weakTopics: string[];
  }) {
    const days = Math.max(1, Math.min(input.daysUntilExam, 21));
    const topics = input.weakTopics.length > 0 ? input.weakTopics : ['review mistakes'];
    const plan: StudyPlanDay[] = Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const topic = topics[index % topics.length];
      const isFinalReview = day > days - 2;
      const focus = isFinalReview ? `${input.exam} final review` : topic;

      return {
        day,
        focus,
        minutes: input.minutesPerDay,
        activities: this.activitiesForDay(day, days, topic, isFinalReview),
        checkpoint: isFinalReview
          ? 'Score a short practice test and review only mistakes.'
          : `Explain ${topic} without notes in 3 minutes.`,
      };
    });

    return {
      exam: input.exam,
      daysUntilExam: days,
      minutesPerDay: input.minutesPerDay,
      weakTopics: topics,
      plan,
      weeklyCadence: 'Study in focused blocks, review prior mistakes every third day, and keep the final two days light.',
    };
  }

  private activitiesForDay(day: number, totalDays: number, topic: string, isFinalReview: boolean) {
    if (isFinalReview) {
      return [
        'Take a timed mini practice test',
        'Review error log',
        'Make a one-page concept sheet',
      ];
    }

    const activities = [
      `Review core notes for ${topic}`,
      `Do active recall questions for ${topic}`,
      'Write mistakes into an error log',
    ];

    if (day % 3 === 0 || day === totalDays - 3) {
      activities.push('Spaced review of previous weak topics');
    }

    return activities;
  }
}
