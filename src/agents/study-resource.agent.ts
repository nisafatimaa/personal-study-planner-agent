import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';
import { StudyKnowledgeBaseService } from '../study/study-kb.service';

@Agent({
  name: 'StudyResourceAgent',
  description: 'Retrieves evidence-based study methods and review tactics from the study knowledge base.',
  systemPrompt:
    'You are a study methods specialist. Use retrieved context only and cite source ids.',
  enableRAG: true,
  ragTopK: 3,
  maxSteps: 4,
  temperature: 0,
})
@Service()
export class StudyResourceAgent {
  constructor(private readonly knowledgeBase: StudyKnowledgeBaseService) {}

  @Tool({
    name: 'searchStudyMethods',
    description: 'Search study method guidance for planning, review, recall, and exam preparation.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        description: 'The study method question or planning context',
        required: true,
      },
      {
        name: 'topK',
        type: 'number',
        description: 'Number of study method snippets to retrieve',
        required: false,
        default: 3,
      },
    ],
  })
  async searchStudyMethods(input: { query: string; topK?: number }) {
    return this.knowledgeBase.answer(input.query, input.topK ?? 3);
  }
}
