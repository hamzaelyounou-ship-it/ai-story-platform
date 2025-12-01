import { useState, useEffect, useRef } from 'react';
import { Edit2, Trash2, Send, BookOpen, Settings, Loader2 } from 'lucide-react';
import { StoryEntry } from '../lib/supabase';
import { StoryService } from '../services/storyService';

interface StoryEditorProps {
  storyId: string;
  onOpenLorebook: () => void;
  onOpenSettings: () => void;
}

export default function StoryEditor({ storyId, onOpenLorebook, onOpenSettings }: StoryEditorProps) {
  const [entries, setEntries] = useState<StoryEntry[]>([]);
  const [userInput, setUserInput] = useState('');
  const [authorNote, setAuthorNote] = useState('');
  const [showAuthorNote, setShowAuthorNote] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const storyService = useRef(new StoryService()).current;
  const endOfEntriesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadEntries();
  }, [storyId]);

  useEffect(() => {
    endOfEntriesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const loadEntries = async () => {
    const data = await storyService.getStoryEntries(storyId);
    setEntries(data);
  };

  const handleSubmit = async () => {
    if (!userInput.trim() || isGenerating) return;

    const userEntry = await storyService.addUserEntry(storyId, userInput.trim());
    if (userEntry) {
      setEntries([...entries, userEntry]);
      setUserInput('');

      setIsGenerating(true);
      const aiEntry = await storyService.generateAIResponse(
        storyId,
        authorNote.trim() || undefined
      );
      setIsGenerating(false);

      if (aiEntry) {
        setEntries(prev => [...prev, aiEntry]);
      }

      if (authorNote.trim()) {
        setAuthorNote('');
        setShowAuthorNote(false);
      }
    }
  };

  const handleEdit = (entry: StoryEntry) => {
    setEditingId(entry.id);
    setEditContent(entry.content);
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editContent.trim()) return;

    const success = await storyService.updateEntry(editingId, editContent.trim());
    if (success) {
      setEntries(
        entries.map(e => (e.id === editingId ? { ...e, content: editContent.trim(), is_edited: true } : e))
      );
      setEditingId(null);
      setEditContent('');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditContent('');
  };

  const handleDelete = async (entryId: string) => {
    const success = await storyService.deleteEntry(entryId);
    if (success) {
      setEntries(entries.filter(e => e.id !== entryId));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-950">
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Story Editor</h1>
        <div className="flex gap-3">
          <button
            onClick={onOpenLorebook}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
          >
            <BookOpen size={18} />
            Lorebook
          </button>
          <button
            onClick={onOpenSettings}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors"
          >
            <Settings size={18} />
            Settings
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {entries.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              <p className="text-lg mb-2">Begin your story...</p>
              <p className="text-sm">Enter your first prompt below to start the adventure.</p>
            </div>
          )}

          {entries.map((entry) => (
            <div key={entry.id} className="group">
              {editingId === entry.id ? (
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full bg-gray-950 text-white border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={8}
                    autoFocus
                  />
                  <div className="flex gap-3 mt-4">
                    <button
                      onClick={handleSaveEdit}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`relative rounded-lg p-6 ${
                    entry.type === 'user'
                      ? 'bg-gray-900 border border-gray-800'
                      : 'bg-gradient-to-br from-gray-900 to-gray-850 border border-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded ${
                          entry.type === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-green-600 text-white'
                        }`}
                      >
                        {entry.type === 'user' ? 'YOU' : 'AI'}
                      </span>
                      {entry.is_edited && (
                        <span className="text-xs text-gray-500">(edited)</span>
                      )}
                    </div>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleEdit(entry)}
                        className="p-1.5 text-gray-400 hover:text-white transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="p-1.5 text-red-400 hover:text-red-300 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">
                    {entry.content}
                  </p>
                </div>
              )}
            </div>
          ))}

          {isGenerating && (
            <div className="bg-gradient-to-br from-gray-900 to-gray-850 border border-gray-700 rounded-lg p-6">
              <div className="flex items-center gap-3 text-gray-400">
                <Loader2 size={20} className="animate-spin" />
                <span>AI is writing...</span>
              </div>
            </div>
          )}

          <div ref={endOfEntriesRef} />
        </div>
      </div>

      <div className="bg-gray-900 border-t border-gray-800 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          {showAuthorNote && (
            <div className="mb-3">
              <textarea
                value={authorNote}
                onChange={(e) => setAuthorNote(e.target.value)}
                placeholder="Author Note: Guide the AI's next response (invisible to story)..."
                className="w-full bg-gray-950 text-gray-300 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm"
                rows={2}
              />
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setShowAuthorNote(!showAuthorNote)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                showAuthorNote
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
              }`}
            >
              {showAuthorNote ? 'Hide Note' : 'Author Note'}
            </button>

            <div className="flex-1 flex gap-3">
              <textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="What happens next? (Shift+Enter for new line, Enter to send)"
                className="flex-1 bg-gray-950 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                disabled={isGenerating}
              />
              <button
                onClick={handleSubmit}
                disabled={!userInput.trim() || isGenerating}
                className="px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-800 disabled:cursor-not-allowed text-white rounded-lg flex items-center gap-2 transition-colors"
              >
                {isGenerating ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <Send size={18} />
                    Send
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
