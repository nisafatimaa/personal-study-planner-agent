import { Body, Controller, Get, Post } from '@hazeljs/core';
import { AgentService } from '@hazeljs/agent';
import type { AgentExecutionResult } from '@hazeljs/agent';
import { StudyCoachAgent } from '../agents/study-coach.agent';
import { StudyIntakeAgent } from '../agents/study-intake.agent';
import { StudyResourceAgent } from '../agents/study-resource.agent';
import { StudyScheduleAgent } from '../agents/study-schedule.agent';
import { StudyPlannerLocalLLMProvider } from '../providers/study-planner-llm.provider';
import { StudyKnowledgeBaseService } from './study-kb.service';

interface StudyRequestBody {
  message: string;
  userId?: string;
  sessionId?: string;
}

@Controller('study')
export class StudyController {
  private runtimeConfigured = false;

  constructor(
    private readonly agentService: AgentService,
    private readonly knowledgeBase: StudyKnowledgeBaseService
  ) {}

  @Post('intake')
  async intake(@Body() body: StudyRequestBody) {
    return this.executeAgent('StudyIntakeAgent', body);
  }

  @Post('resources')
  async resources(@Body() body: StudyRequestBody) {
    return this.executeAgent('StudyResourceAgent', body);
  }

  @Post('schedule')
  async schedule(@Body() body: StudyRequestBody) {
    return this.executeAgent('StudyScheduleAgent', body);
  }

  @Post('coach')
  async coach(@Body() body: StudyRequestBody) {
    return this.executeAgent('StudyCoachAgent', body);
  }

  @Post('supervisor')
  async supervisor(@Body() body: StudyRequestBody) {
    this.ensureRuntimeConfigured();
    const runtime = this.agentService.getRuntime();
    const supervisor = runtime.createSupervisor({
      name: 'study-planner-supervisor',
      workers: ['StudyIntakeAgent', 'StudyResourceAgent', 'StudyScheduleAgent'],
      maxRounds: 4,
      systemPrompt:
        'You supervise a personal study planner. Route profile extraction to StudyIntakeAgent, study method questions to StudyResourceAgent, and concrete plan creation to StudyScheduleAgent. Finish as soon as the delegated result is sufficient.',
    });

    const result = await supervisor.run(body.message, {
      sessionId: body.sessionId,
      userId: body.userId,
    });

    return {
      response: result.response,
      success: result.success,
      rounds: result.rounds.map((round) => ({
        round: round.round,
        worker: round.decision.worker ?? 'supervisor',
        action: round.decision.action,
        thought: round.decision.thought ?? null,
      })),
      duration: result.totalDuration,
    };
  }

  @Post('rag/search')
  async ragSearch(@Body() body: { query: string; topK?: number }) {
    return this.knowledgeBase.answer(body.query, body.topK ?? 3);
  }

  @Get('runtime')
  async runtime() {
    this.ensureRuntimeConfigured();
    const runtime = this.agentService.getRuntime();
    return {
      agents: runtime.getAgents(),
      tools: Object.fromEntries(
        runtime.getAgents().map((agent) => [
          agent,
          runtime.getAgentTools(agent).map((tool) => tool.name),
        ])
      ),
      metrics: runtime.getMetricsSummary(),
      circuitBreaker: runtime.getCircuitBreakerStatus(),
      rateLimiter: runtime.getRateLimiterStatus(),
      health: await runtime.healthCheck(),
    };
  }

  private async executeAgent(agentName: string, body: StudyRequestBody) {
    this.ensureRuntimeConfigured();
    const result = await this.agentService.execute(agentName, body.message, {
      sessionId: body.sessionId,
      userId: body.userId,
      enableMemory: true,
      enableRAG: agentName === 'StudyResourceAgent',
      metadata: {
        channel: 'api',
        demo: 'personal-study-planner-agent',
      },
    });

    return this.formatExecution(result);
  }

  private formatExecution(result: AgentExecutionResult) {
    return {
      executionId: result.executionId,
      agentId: result.agentId,
      state: result.state,
      response: result.response,
      error: result.error?.message,
      duration: result.duration,
      steps: result.steps.map((step) => ({
        step: step.stepNumber,
        state: step.state,
        action: step.action?.type,
        tool: step.action?.toolName ?? null,
        toolInput: step.action?.toolInput ?? null,
        toolOutput: step.result?.output ?? null,
        error: step.error?.message ?? step.result?.error ?? null,
        duration: step.duration ?? null,
      })),
    };
  }

  private ensureRuntimeConfigured() {
    if (this.runtimeConfigured) {
      return;
    }

    const runtime = this.agentService.getRuntime();
    runtime.setLLMProvider(new StudyPlannerLocalLLMProvider());
    (runtime as unknown as { toolRegistry?: { clear: () => void } }).toolRegistry?.clear();

    const registeredAgents = new Set(runtime.getAgents());
    if (!registeredAgents.has('StudyIntakeAgent')) {
      runtime.registerAgent(StudyIntakeAgent);
    }
    if (!registeredAgents.has('StudyResourceAgent')) {
      runtime.registerAgent(StudyResourceAgent as new (...args: unknown[]) => unknown);
    }
    if (!registeredAgents.has('StudyScheduleAgent')) {
      runtime.registerAgent(StudyScheduleAgent);
    }
    if (!registeredAgents.has('StudyCoachAgent')) {
      runtime.registerAgent(StudyCoachAgent);
    }

    runtime.registerAgentInstance('StudyIntakeAgent', new StudyIntakeAgent());
    runtime.registerAgentInstance('StudyResourceAgent', new StudyResourceAgent(this.knowledgeBase));
    runtime.registerAgentInstance('StudyScheduleAgent', new StudyScheduleAgent());
    runtime.registerAgentInstance('StudyCoachAgent', new StudyCoachAgent());
    this.runtimeConfigured = true;
  }
}
