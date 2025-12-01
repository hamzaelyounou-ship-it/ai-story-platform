import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Story = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
  model_provider: string;
  model_name: string;
  api_key: string | null;
};

export type StoryEntry = {
  id: string;
  story_id: string;
  content: string;
  type: 'user' | 'ai' | 'author_note';
  sequence: number;
  created_at: string;
  is_edited: boolean;
};

export type WorldInfo = {
  id: string;
  story_id: string;
  category: 'world_rule' | 'character' | 'power_system' | 'location' | 'custom';
  name: string;
  description: string;
  keywords: string[];
  priority: number;
  created_at: string;
};

export type StoryMemory = {
  id: string;
  story_id: string;
  summary: string;
  content_hash: string;
  entry_range_start: number;
  entry_range_end: number;
  embedding: number[] | null;
  created_at: string;
};
