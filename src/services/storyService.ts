import { supabase, Story, StoryEntry, WorldInfo } from '../lib/supabase';
import { AIService, AIMessage } from './aiService';
import { MemoryService } from './memoryService';

export class StoryService {
  private memoryService: MemoryService;

  constructor() {
    this.memoryService = new MemoryService();
  }

  async createStory(
    title: string,
    description: string,
    modelProvider: string,
    modelName: string,
    apiKey: string
  ): Promise<Story | null> {
    const { data, error } = await supabase
      .from('stories')
      .insert({
        title,
        description,
        model_provider: modelProvider,
        model_name: modelName,
        api_key: apiKey,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating story:', error);
      return null;
    }

    return data;
  }

  async getStory(id: string): Promise<Story | null> {
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching story:', error);
      return null;
    }

    return data;
  }

  async getAllStories(): Promise<Story[]> {
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching stories:', error);
      return [];
    }

    return data || [];
  }

  async getStoryEntries(storyId: string): Promise<StoryEntry[]> {
    const { data, error } = await supabase
      .from('story_entries')
      .select('*')
      .eq('story_id', storyId)
      .order('sequence', { ascending: true });

    if (error) {
      console.error('Error fetching entries:', error);
      return [];
    }

    return data || [];
  }

  async addUserEntry(storyId: string, content: string): Promise<StoryEntry | null> {
    const entries = await this.getStoryEntries(storyId);
    const nextSequence = entries.length > 0 ? Math.max(...entries.map(e => e.sequence)) + 1 : 1;

    const { data, error } = await supabase
      .from('story_entries')
      .insert({
        story_id: storyId,
        content,
        type: 'user',
        sequence: nextSequence,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding user entry:', error);
      return null;
    }

    await this.updateStoryTimestamp(storyId);
    return data;
  }

  async generateAIResponse(
    storyId: string,
    authorNote?: string
  ): Promise<StoryEntry | null> {
    const story = await this.getStory(storyId);
    if (!story || !story.api_key) return null;

    const entries = await this.getStoryEntries(storyId);
    const worldInfo = await this.getWorldInfo(storyId);

    const systemPrompt = await this.buildSystemPrompt(storyId, worldInfo, authorNote);
    const conversationHistory = this.buildConversationHistory(entries);

    const aiService = new AIService(
      story.model_provider as any,
      story.api_key,
      story.model_name
    );

    const messages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
    ];

    const response = await aiService.generateResponse(messages);

    if (response.error || !response.content) {
      console.error('AI generation error:', response.error);
      return null;
    }

    const nextSequence = entries.length > 0 ? Math.max(...entries.map(e => e.sequence)) + 1 : 1;

    const { data, error } = await supabase
      .from('story_entries')
      .insert({
        story_id: storyId,
        content: response.content,
        type: 'ai',
        sequence: nextSequence,
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving AI response:', error);
      return null;
    }

    await this.updateStoryTimestamp(storyId);

    if (entries.length > 0 && entries.length % 5 === 0) {
      const recentEntries = entries.slice(-5);
      await this.memoryService.summarizeEntries(recentEntries, storyId);
    }

    return data;
  }

  async updateEntry(entryId: string, content: string): Promise<boolean> {
    const { error } = await supabase
      .from('story_entries')
      .update({ content, is_edited: true })
      .eq('id', entryId);

    if (error) {
      console.error('Error updating entry:', error);
      return false;
    }

    return true;
  }

  async deleteEntry(entryId: string): Promise<boolean> {
    const { error } = await supabase.from('story_entries').delete().eq('id', entryId);

    if (error) {
      console.error('Error deleting entry:', error);
      return false;
    }

    return true;
  }

  private async getWorldInfo(storyId: string): Promise<WorldInfo[]> {
    const { data, error } = await supabase
      .from('world_info')
      .select('*')
      .eq('story_id', storyId)
      .order('priority', { ascending: false });

    if (error) {
      console.error('Error fetching world info:', error);
      return [];
    }

    return data || [];
  }

  private async buildSystemPrompt(
    storyId: string,
    worldInfo: WorldInfo[],
    authorNote?: string
  ): Promise<string> {
    let prompt = `You are an expert creative writer and storyteller. Your role is to continue the narrative in a compelling, immersive way that matches the story's tone and style.

CRITICAL INSTRUCTIONS:
- Write in a vivid, descriptive prose style
- Maintain consistency with established plot points and character traits
- Never repeat previous events unless directly relevant
- Advance the story meaningfully with each response
- Write 2-4 paragraphs unless the situation calls for more or less
- Show don't tell - use sensory details and character actions
`;

    if (worldInfo.length > 0) {
      prompt += '\n\n=== WORLD INFORMATION (MUST FOLLOW STRICTLY) ===\n';

      const categorized = {
        world_rule: worldInfo.filter(w => w.category === 'world_rule'),
        power_system: worldInfo.filter(w => w.category === 'power_system'),
        character: worldInfo.filter(w => w.category === 'character'),
        location: worldInfo.filter(w => w.category === 'location'),
        custom: worldInfo.filter(w => w.category === 'custom'),
      };

      if (categorized.world_rule.length > 0) {
        prompt += '\nWORLD RULES:\n';
        categorized.world_rule.forEach(w => {
          prompt += `- ${w.name}: ${w.description}\n`;
        });
      }

      if (categorized.power_system.length > 0) {
        prompt += '\nPOWER SYSTEMS:\n';
        categorized.power_system.forEach(w => {
          prompt += `- ${w.name}: ${w.description}\n`;
        });
      }

      if (categorized.character.length > 0) {
        prompt += '\nCHARACTERS:\n';
        categorized.character.forEach(w => {
          prompt += `- ${w.name}: ${w.description}\n`;
        });
      }

      if (categorized.location.length > 0) {
        prompt += '\nLOCATIONS:\n';
        categorized.location.forEach(w => {
          prompt += `- ${w.name}: ${w.description}\n`;
        });
      }

      if (categorized.custom.length > 0) {
        prompt += '\nADDITIONAL INFO:\n';
        categorized.custom.forEach(w => {
          prompt += `- ${w.name}: ${w.description}\n`;
        });
      }
    }

    const entries = await this.getStoryEntries(storyId);
    if (entries.length > 5) {
      const recentContext = entries.slice(-5).map(e => e.content).join(' ');
      const memories = await this.memoryService.retrieveRelevantMemories(
        storyId,
        recentContext,
        3
      );

      if (memories.length > 0) {
        prompt += '\n\n=== RELEVANT PAST EVENTS ===\n';
        memories.forEach(m => {
          prompt += `- ${m.summary}\n`;
        });
      }
    }

    if (authorNote) {
      prompt += `\n\n=== AUTHOR GUIDANCE ===\n${authorNote}\n`;
    }

    return prompt;
  }

  private buildConversationHistory(entries: StoryEntry[]): AIMessage[] {
    const recentEntries = entries.slice(-10);

    return recentEntries
      .filter(e => e.type !== 'author_note')
      .map(e => ({
        role: e.type === 'ai' ? ('assistant' as const) : ('user' as const),
        content: e.content,
      }));
  }

  private async updateStoryTimestamp(storyId: string): Promise<void> {
    await supabase.from('stories').update({ updated_at: new Date().toISOString() }).eq('id', storyId);
  }
}
