import { supabase, StoryEntry, StoryMemory } from '../lib/supabase';

export class MemoryService {
  async summarizeEntries(entries: StoryEntry[], storyId: string): Promise<void> {
    if (entries.length === 0) return;

    const content = entries.map(e => e.content).join('\n\n');
    const contentHash = this.hashContent(content);

    const { data: existing } = await supabase
      .from('story_memory')
      .select('id')
      .eq('content_hash', contentHash)
      .maybeSingle();

    if (existing) return;

    const summary = this.generateSummary(entries);
    const embedding = await this.generateEmbedding(summary);

    await supabase.from('story_memory').insert({
      story_id: storyId,
      summary,
      content_hash: contentHash,
      entry_range_start: entries[0].sequence,
      entry_range_end: entries[entries.length - 1].sequence,
      embedding,
    });
  }

  async retrieveRelevantMemories(
    storyId: string,
    currentContext: string,
    limit: number = 5
  ): Promise<StoryMemory[]> {
    const queryEmbedding = await this.generateEmbedding(currentContext);

    if (!queryEmbedding) {
      const { data, error } = await supabase
        .from('story_memory')
        .select('*')
        .eq('story_id', storyId)
        .order('entry_range_end', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error retrieving memories:', error);
        return [];
      }

      return data || [];
    }

    const { data, error } = await supabase.rpc('match_story_memories', {
      query_embedding: queryEmbedding,
      match_story_id: storyId,
      match_count: limit,
    });

    if (error) {
      console.error('Error retrieving memories:', error);

      const { data: fallbackData } = await supabase
        .from('story_memory')
        .select('*')
        .eq('story_id', storyId)
        .order('entry_range_end', { ascending: false })
        .limit(limit);

      return fallbackData || [];
    }

    return data || [];
  }

  private generateSummary(entries: StoryEntry[]): string {
    const content = entries
      .filter(e => e.type !== 'author_note')
      .map(e => e.content)
      .join(' ');

    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const importantSentences = sentences.slice(0, Math.min(5, sentences.length));

    return importantSentences.join('. ') + '.';
  }

  private async generateEmbedding(text: string): Promise<number[] | null> {
    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('openai_api_key') || ''}`,
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: text,
          dimensions: 384,
        }),
      });

      if (!response.ok) {
        console.warn('Embedding generation failed, falling back to keyword search');
        return null;
      }

      const data = await response.json();
      return data.data[0].embedding;
    } catch (error) {
      console.warn('Embedding generation error:', error);
      return null;
    }
  }

  private hashContent(content: string): string {
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }
}
