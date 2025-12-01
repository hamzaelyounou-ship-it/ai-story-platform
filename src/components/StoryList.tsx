import { useState, useEffect } from 'react';
import { Plus, Book, Clock, Trash2 } from 'lucide-react';
import { supabase, Story } from '../lib/supabase';

interface StoryListProps {
  onSelectStory: (storyId: string) => void;
  onCreateStory: () => void;
}

export default function StoryList({ onSelectStory, onCreateStory }: StoryListProps) {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStories();
  }, []);

  const loadStories = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      setStories(data);
    }
    setLoading(false);
  };

  const handleDelete = async (e: React.MouseEvent, storyId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this story? This cannot be undone.')) {
      return;
    }

    await supabase.from('stories').delete().eq('id', storyId);
    loadStories();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">AI Storyteller</h1>
          <p className="text-xl text-gray-400">
            Create immersive stories with advanced AI and long-term memory
          </p>
        </div>

        <button
          onClick={onCreateStory}
          className="w-full max-w-2xl mx-auto mb-8 px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-blue-500/50"
        >
          <Plus size={24} />
          <span className="text-lg font-semibold">Create New Story</span>
        </button>

        {loading ? (
          <div className="text-center py-12 text-gray-500">
            <p>Loading stories...</p>
          </div>
        ) : stories.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Book size={64} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg mb-2">No stories yet</p>
            <p className="text-sm">Create your first story to begin your adventure</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story) => (
              <div
                key={story.id}
                onClick={() => onSelectStory(story.id)}
                className="group bg-gradient-to-br from-gray-900 to-gray-850 border border-gray-800 hover:border-gray-700 rounded-xl p-6 cursor-pointer transition-all hover:shadow-xl hover:scale-105"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-blue-400 transition-colors">
                      {story.title}
                    </h3>
                    {story.description && (
                      <p className="text-sm text-gray-400 line-clamp-2">{story.description}</p>
                    )}
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, story.id)}
                    className="p-2 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Clock size={14} />
                    <span>{formatDate(story.updated_at)}</span>
                  </div>
                  <div className="px-2 py-1 bg-gray-800 rounded text-gray-400">
                    {story.model_provider}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
