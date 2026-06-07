import path from 'path';
import { AgentRuntime } from '@hazeljs/agent';
import {
  loadGoldenDatasetFromJson,
  reportEvalForCi,
  runGoldenDataset,
} from '@hazeljs/eval';
import { StudyCoachAgent } from '../agents/study-coach.agent';
import { StudyIntakeAgent } from '../agents/study-intake.agent';
import { StudyResourceAgent } from '../agents/study-resource.agent';
import { StudyScheduleAgent } from '../agents/study-schedule.agent';
import { StudyPlannerLocalLLMProvider } from '../providers/study-planner-llm.provider';
import { StudyKnowledgeBaseService } from '../study/study-kb.service';

async function main() {
  const datasetPath = path.join(process.cwd(), 'eval/golden.study.json');
  const dataset = loadGoldenDatasetFromJson(datasetPath);
  const runtime = await createRuntime();

  const result = await runGoldenDataset(
    dataset,
    async ({ id, input }) => {
      const testCase = dataset.cases.find((item) => item.id === id);
      const agent = String(testCase?.metadata?.agent ?? 'StudyCoachAgent');
      const output = await runtime.execute(agent, input, {
        userId: 'eval-student',
        sessionId: `eval-${id}`,
        enableMemory: true,
      });

      return {
        output: output.response ?? output.error?.message ?? '',
        toolCalls: output.steps
          .map((step) => step.action?.toolName)
          .filter((toolName): toolName is string => Boolean(toolName)),
        retrievedIds: collectRetrievedIds(output.steps),
      };
    },
    {
      concurrency: 1,
      minAverageScore: 0.8,
    }
  );

  reportEvalForCi(result, { exitOnFail: process.env.CI === 'true' });
  await runtime.shutdown();
}

async function createRuntime() {
  const knowledgeBase = new StudyKnowledgeBaseService();
  await knowledgeBase.onModuleInit();

  const runtime = new AgentRuntime({
    llmProvider: new StudyPlannerLocalLLMProvider(),
    defaultMaxSteps: 8,
    enableObservability: true,
    enableMetrics: true,
    enableRetry: true,
    enableCircuitBreaker: true,
  });

  runtime.registerAgent(StudyIntakeAgent);
  runtime.registerAgent(StudyResourceAgent as new (...args: unknown[]) => unknown);
  runtime.registerAgent(StudyScheduleAgent);
  runtime.registerAgent(StudyCoachAgent);
  runtime.registerAgentInstance('StudyIntakeAgent', new StudyIntakeAgent());
  runtime.registerAgentInstance('StudyResourceAgent', new StudyResourceAgent(knowledgeBase));
  runtime.registerAgentInstance('StudyScheduleAgent', new StudyScheduleAgent());
  runtime.registerAgentInstance('StudyCoachAgent', new StudyCoachAgent());

  return runtime;
}

function collectRetrievedIds(steps: Array<{ result?: { output?: unknown } }>) {
  return steps.flatMap((step) => {
    const output = step.result?.output;
    if (!isKnowledgeOutput(output)) {
      return [];
    }

    return output.sources.map((source) => source.id);
  });
}

function isKnowledgeOutput(output: unknown): output is { sources: Array<{ id: string }> } {
  return (
    typeof output === 'object' &&
    output !== null &&
    Array.isArray((output as { sources?: unknown }).sources)
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
