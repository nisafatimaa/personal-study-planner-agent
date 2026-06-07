import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';
import type { StudyUrgency } from '../data/study-fixtures';

@Agent({
  name: 'StudyIntakeAgent',
  description: 'Extracts exam goals, time constraints, weak topics, learning style, and urgency.',
  systemPrompt:
    'You are a study intake specialist. Extract the student profile before any schedule is created.',
  maxSteps: 4,
  temperature: 0,
})
@Service()
export class StudyIntakeAgent {
  @Tool({
    name: 'extractStudyProfile',
    description: 'Extract structured study planning information from a student request.',
    parameters: [
      {
        name: 'message',
        type: 'string',
        description: 'The raw student request',
        required: true,
      },
      {
        name: 'studentId',
        type: 'string',
        description: 'Student id when available',
        required: false,
      },
    ],
  })
  async extractStudyProfile(input: { message: string; studentId?: string }) {
    const message = input.message;
    const daysUntilExam = this.extractNumber(message, /(\d+)\s*days?/i) ?? 14;
    const minutesPerDay = this.extractNumber(message, /(\d+)\s*(?:minutes?|mins?|min)/i) ?? 60;
    const exam = this.extractExam(message) ?? 'general exam';
    const weakTopics = this.extractWeakTopics(message);
    const urgency = this.detectUrgency(daysUntilExam, minutesPerDay);

    return {
      studentId: input.studentId ?? 'student-demo',
      exam,
      daysUntilExam,
      minutesPerDay,
      weakTopics,
      preferredStyle: this.detectStyle(message),
      urgency,
      constraints: {
        totalAvailableMinutes: daysUntilExam * minutesPerDay,
        needsCompactPlan: daysUntilExam <= 7,
      },
    };
  }

  private extractNumber(message: string, pattern: RegExp): number | undefined {
    const match = message.match(pattern);
    return match ? Number(match[1]) : undefined;
  }

  private extractExam(message: string): string | undefined {
    const match = message.match(/\b(?:for|my)\s+([a-z ]+?)\s+exam\b/i);
    return match?.[1]?.trim().toLowerCase();
  }

  private extractWeakTopics(message: string): string[] {
    const match = message.match(/weak topics? (?:are|:)\s*([^.;]+)/i);
    if (!match) {
      return ['review mistakes', 'practice questions'];
    }

    return match[1]
      .split(/,|and/i)
      .map((topic) => topic.trim())
      .filter(Boolean);
  }

  private detectStyle(message: string) {
    const lower = message.toLowerCase();
    if (/\bdiagram|visual|chart|map\b/.test(lower)) {
      return 'visual';
    }

    if (/\bpractice|problem|quiz|test\b/.test(lower)) {
      return 'practice';
    }

    if (/\bread|notes|textbook\b/.test(lower)) {
      return 'reading';
    }

    return 'mixed';
  }

  private detectUrgency(daysUntilExam: number, minutesPerDay: number): StudyUrgency {
    if (daysUntilExam <= 3 || minutesPerDay < 30) {
      return 'high';
    }

    if (daysUntilExam <= 10 || minutesPerDay < 60) {
      return 'medium';
    }

    return 'low';
  }
}
