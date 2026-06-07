import { HazelModule } from '@hazeljs/core';
import { AIModule } from '@hazeljs/ai';
import { AgentModule } from '@hazeljs/agent';
import { CacheModule } from '@hazeljs/cache';
import { ConfigModule } from '@hazeljs/config';
import { GuardrailsModule } from '@hazeljs/guardrails';
import { InspectorModule } from '@hazeljs/inspector';
import { RAGModule } from '@hazeljs/rag';
import { StudyCoachAgent } from './agents/study-coach.agent';
import { StudyIntakeAgent } from './agents/study-intake.agent';
import { StudyResourceAgent } from './agents/study-resource.agent';
import { StudyScheduleAgent } from './agents/study-schedule.agent';
import { HealthController } from './health.controller';
import { StudyPlannerLocalLLMProvider } from './providers/study-planner-llm.provider';
import { StudyController } from './study/study.controller';
import { StudyKnowledgeBaseService } from './study/study-kb.service';

@HazelModule({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env', '.env.local'],
      isGlobal: true,
    }) as any,
    CacheModule.forRoot({
      strategy: 'memory',
      isGlobal: true,
    }) as any,
    InspectorModule.forRoot({
      inspectorBasePath: '/__hazel',
      developmentOnly: true,
    }) as any,
    GuardrailsModule.forRoot({
      redactPIIByDefault: true,
      blockInjectionByDefault: true,
      blockToxicityByDefault: true,
    }) as any,
    AIModule,
    RAGModule,
    AgentModule.forRoot({
      runtime: {
        llmProvider: new StudyPlannerLocalLLMProvider(),
        defaultMaxSteps: 8,
        defaultTimeout: 15000,
        enableObservability: true,
        enableMetrics: true,
        enableRetry: true,
        enableCircuitBreaker: true,
        rateLimitPerMinute: 120,
      },
    }) as any,
  ],
  controllers: [HealthController, StudyController],
  providers: [
    StudyKnowledgeBaseService,
    StudyIntakeAgent,
    StudyResourceAgent,
    StudyScheduleAgent,
    StudyCoachAgent,
  ],
})
export class AppModule {}
