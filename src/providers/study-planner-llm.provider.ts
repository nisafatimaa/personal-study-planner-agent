import type {
  LLMChatRequest,
  LLMChatResponse,
  LLMProvider,
  LLMToolCall,
} from '@hazeljs/agent';

type Route = 'intake' | 'resources' | 'schedule';

export class StudyPlannerLocalLLMProvider implements LLMProvider {
  async chat(request: LLMChatRequest): Promise<LLMChatResponse> {
    const system = request.messages.find((message) => message.role === 'system')?.content ?? '';
    const user = request.messages[request.messages.length - 1]?.content ?? '';
    const transcript = request.messages.map((message) => message.content).join('\n');
    const toolNames = request.tools?.map((tool) => tool.function.name) ?? [];

    if (system.includes('Available workers:')) {
      return this.routeSupervisor(user);
    }

    if (toolNames.includes('extractStudyProfile')) {
      return this.runIntake(user, transcript);
    }

    if (toolNames.includes('searchStudyMethods')) {
      return this.runResources(user, transcript);
    }

    if (toolNames.includes('createStudySchedule')) {
      return this.runSchedule(user, transcript);
    }

    if (toolNames.includes('analyzeStudyRequest')) {
      return this.runCoach(user, transcript);
    }

    return this.response('I can help build a focused study plan with retrieval-backed study methods.');
  }

  async *streamChat(request: LLMChatRequest): AsyncIterable<{ content?: string; done?: boolean }> {
    const response = await this.chat(request);
    for (const token of response.content.split(/(\s+)/).filter(Boolean)) {
      yield { content: token };
    }
    yield { done: true };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  getSupportedModels(): string[] {
    return ['local-study-planner'];
  }

  private routeSupervisor(userMessage: string): LLMChatResponse {
    const task = this.extractOriginalTask(userMessage);
    const completed = userMessage.includes('Work completed so far:');

    if (completed) {
      return this.response(
        JSON.stringify({
          action: 'finish',
          thought: 'The specialist returned enough study-planning context.',
          response: this.summarizeFromContext(userMessage),
        })
      );
    }

    const route = this.pickRoute(task);
    const workerByRoute: Record<Route, string> = {
      intake: 'StudyIntakeAgent',
      resources: 'StudyResourceAgent',
      schedule: 'StudyScheduleAgent',
    };

    return this.response(
      JSON.stringify({
        action: 'delegate',
        worker: workerByRoute[route],
        subtask: task,
        thought: `Route to ${workerByRoute[route]} based on the study request.`,
      })
    );
  }

  private runIntake(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: extractStudyProfile]')) {
      return this.toolCall('extractStudyProfile', {
        message: user,
        studentId: this.extractStudentId(user) ?? 'student-demo',
      });
    }

    return this.response('Study intake complete. The profile includes exam, timeline, daily capacity, weak topics, and urgency.');
  }

  private runResources(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: searchStudyMethods]')) {
      return this.toolCall('searchStudyMethods', {
        query: user,
        topK: 3,
      });
    }

    return this.response('Study method lookup complete. Use the retrieved methods and cite source ids.');
  }

  private runSchedule(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: createStudySchedule]')) {
      return this.toolCall('createStudySchedule', {
        exam: this.extractExam(user) ?? 'general exam',
        daysUntilExam: this.extractDays(user) ?? 14,
        minutesPerDay: this.extractMinutes(user) ?? 90,
        weakTopics: this.extractWeakTopics(user),
      });
    }

    return this.response('Study schedule complete. Return the plan, daily cadence, and review checkpoints from the tool result.');
  }

  private runCoach(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: analyzeStudyRequest]')) {
      return this.toolCall('analyzeStudyRequest', { input: user });
    }

    if (!transcript.includes('[Tool: getStudyMethods]')) {
      return this.toolCall('getStudyMethods', { input: user });
    }

    if (!transcript.includes('[Tool: buildStudySchedule]')) {
      return this.toolCall('buildStudySchedule', { input: user });
    }

    return this.response('Personal study plan complete. Combine intake, study methods, and schedule into a concise plan.');
  }

  private pickRoute(text: string): Route {
    const lower = text.toLowerCase();
    if (/\bplan|schedule|days|minutes|exam|study\b/.test(lower)) {
      return 'schedule';
    }

    if (/\bmethod|remember|recall|review|practice|how should\b/.test(lower)) {
      return 'resources';
    }

    return 'intake';
  }

  private summarizeFromContext(context: string): string {
    const result = context
      .split('Result:')
      .pop()
      ?.split('Decide the next action.')[0]
      ?.trim();
    return result || 'The study request was routed and completed.';
  }

  private extractOriginalTask(prompt: string): string {
    const match = prompt.match(/Original task:\s*([\s\S]*?)(?:\n\n|$)/i);
    return match?.[1]?.trim() || prompt;
  }

  private toolCall(name: string, args: Record<string, unknown>): LLMChatResponse {
    const call: LLMToolCall = {
      id: `call_${name}_${Date.now()}`,
      type: 'function',
      function: {
        name,
        arguments: JSON.stringify(args),
      },
    };

    return {
      content: `Calling ${name}.`,
      tool_calls: [call],
      finishReason: 'tool_calls',
    };
  }

  private response(content: string): LLMChatResponse {
    return {
      content,
      finishReason: 'stop',
      usage: {
        promptTokens: 0,
        completionTokens: content.length,
        totalTokens: content.length,
      },
    };
  }

  private extractStudentId(text: string): string | undefined {
    return text.match(/\bstudent-\w+\b/i)?.[0].toLowerCase();
  }

  private extractDays(text: string): number | undefined {
    const match = text.match(/(\d+)\s*(?:days?|day)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractMinutes(text: string): number | undefined {
    const match = text.match(/(\d+)\s*(?:minutes?|mins?|min)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractExam(text: string): string | undefined {
    const match = text.match(/\b(?:for|my)\s+([a-z ]+?)\s+exam\b/i);
    return match?.[1]?.trim().toLowerCase();
  }

  private extractWeakTopics(text: string): string[] {
    const match = text.match(/weak topics? (?:are|:)\s*([^.;]+)/i);
    if (!match) {
      return ['practice questions', 'review mistakes'];
    }

    return match[1]
      .split(/,|and/i)
      .map((topic) => topic.trim())
      .filter(Boolean);
  }
}
