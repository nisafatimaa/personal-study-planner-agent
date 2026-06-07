import type { EmbeddingProvider } from '@hazeljs/rag';

export class LocalStudyEmbeddingProvider implements EmbeddingProvider {
  private readonly vocabulary = [
    'active',
    'recall',
    'quiz',
    'spaced',
    'repetition',
    'review',
    'interleaving',
    'practice',
    'exam',
    'break',
    'biology',
    'math',
    'weak',
    'topic',
  ];

  async embed(text: string): Promise<number[]> {
    const normalized = text.toLowerCase();
    return this.vocabulary.map((term) => {
      const matches = normalized.match(new RegExp(`\\b${term}\\b`, 'g'));
      return matches?.length ?? 0;
    });
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.embed(text)));
  }

  getDimension(): number {
    return this.vocabulary.length;
  }
}
