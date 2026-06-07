import { Service } from '@hazeljs/core';
import { Agent, Delegate } from '@hazeljs/agent';

@Agent({
  name: 'StudyCoachAgent',
  description: 'Coordinates intake, study-method retrieval, and schedule creation for a personal study plan.',
  systemPrompt:
    'You are the study coach orchestrator. Extract constraints, retrieve study methods, then build a practical schedule.',
  maxSteps: 8,
  temperature: 0,
})
@Service()
export class StudyCoachAgent {
  @Delegate({
    agent: 'StudyIntakeAgent',
    description: 'Extract exam, timeline, weak topics, capacity, and urgency from a student request.',
    inputField: 'input',
  })
  async analyzeStudyRequest(input: string): Promise<string> {
    return '';
  }

  @Delegate({
    agent: 'StudyResourceAgent',
    description: 'Retrieve evidence-based study methods for the student request.',
    inputField: 'input',
  })
  async getStudyMethods(input: string): Promise<string> {
    return '';
  }

  @Delegate({
    agent: 'StudyScheduleAgent',
    description: 'Build a day-by-day study schedule from the student request.',
    inputField: 'input',
  })
  async buildStudySchedule(input: string): Promise<string> {
    return '';
  }
}
