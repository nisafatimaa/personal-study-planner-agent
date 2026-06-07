import type { Document } from '@hazeljs/rag';

export type StudyUrgency = 'low' | 'medium' | 'high';

export interface StudyProfile {
  studentId: string;
  exam: string;
  daysUntilExam: number;
  minutesPerDay: number;
  weakTopics: string[];
  preferredStyle: 'visual' | 'practice' | 'reading' | 'mixed';
}

export interface StudyPlanDay {
  day: number;
  focus: string;
  minutes: number;
  activities: string[];
  checkpoint: string;
}

export const sampleProfiles: StudyProfile[] = [
  {
    studentId: 'student-1',
    exam: 'biology',
    daysUntilExam: 14,
    minutesPerDay: 90,
    weakTopics: ['photosynthesis', 'genetics'],
    preferredStyle: 'mixed',
  },
  {
    studentId: 'student-2',
    exam: 'algebra',
    daysUntilExam: 7,
    minutesPerDay: 60,
    weakTopics: ['quadratic equations', 'word problems'],
    preferredStyle: 'practice',
  },
];

export const studyMethodDocuments: Document[] = [
  {
    id: 'method-active-recall',
    content:
      'Active recall: students remember more when they close notes and retrieve answers from memory. Use short quizzes, blank-page summaries, and flashcards after each study block.',
    metadata: { source: 'learning-science', topic: 'active-recall' },
  },
  {
    id: 'method-spaced-repetition',
    content:
      'Spaced repetition: review weak topics multiple times with increasing gaps. A two-week plan should revisit difficult topics on days 1, 3, 6, 10, and 13.',
    metadata: { source: 'learning-science', topic: 'spaced-repetition' },
  },
  {
    id: 'method-interleaving',
    content:
      'Interleaving: mix related problem types instead of studying one topic for too long. This is especially useful for math, physics, chemistry, and exam problem solving.',
    metadata: { source: 'learning-science', topic: 'interleaving' },
  },
  {
    id: 'method-exam-review',
    content:
      'Exam review: the final two days should emphasize practice tests, error logs, formula or concept sheets, and light review. Avoid learning large new chapters at the last moment.',
    metadata: { source: 'study-runbook', topic: 'exam-review' },
  },
  {
    id: 'method-breaks',
    content:
      'Study breaks: for sessions over 60 minutes, split work into focused blocks with a 5 to 10 minute break. Students should sleep well before exams instead of cramming overnight.',
    metadata: { source: 'study-runbook', topic: 'healthy-study' },
  },
];
