import { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { AVAILABLE_MODELS, AIProvider } from '../services/aiService';
import { StoryService } from '../services/storyService';

interface CreateStoryProps {
  onClose: () => void;
  onCreated: (storyId: string) => void;
}

export default function CreateStory({ onClose, onCreated }: CreateStoryProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [provider, setProvider] = useState<AIProvider>('openrouter');
  const [modelName, setModelName] = useState('anthropic/claude-3.5-sonnet');
  const [apiKey, setApiKey] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!title.trim() || !apiKey.trim()) return;

    setIsCreating(true);
    const storyService = new StoryService();
    const story = await storyService.createStory(
      title.trim(),
      description.trim(),
      provider,
      modelName,
      apiKey.trim()
    );
    setIsCreating(false);

    if (story) {
      onCreated(story.id);
    }
  };

  const availableModels = AVAILABLE_MODELS[provider];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl w-full max-w-2xl shadow-2xl">
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles size={28} className="text-blue-500" />
            <h2 className="text-2xl font-bold text-white">Create New Story</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Story Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a captivating title..."
              className="w-full px-4 py-3 bg-gray-950 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of your story world..."
              rows={3}
              className="w-full px-4 py-3 bg-gray-950 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="border-t border-gray-800 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">AI Configuration</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  AI Provider *
                </label>
                <select
                  value={provider}
                  onChange={(e) => {
                    const newProvider = e.target.value as AIProvider;
                    setProvider(newProvider);
                    setModelName(AVAILABLE_MODELS[newProvider][0].id);
                  }}
                  className="w-full px-4 py-3 bg-gray-950 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="openrouter">OpenRouter (Recommended)</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="openai">OpenAI</option>
                </select>
                <p className="text-xs text-gray-500 mt-2">
                  OpenRouter provides access to multiple models with a single API key
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Model *</label>
                <select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-950 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {availableModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  API Key *
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="w-full px-4 py-3 bg-gray-950 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-2">
                  {provider === 'openrouter' && (
                    <>
                      Get your key at{' '}
                      <a
                        href="https://openrouter.ai"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        openrouter.ai
                      </a>
                    </>
                  )}
                  {provider === 'anthropic' && (
                    <>
                      Get your key at{' '}
                      <a
                        href="https://console.anthropic.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        console.anthropic.com
                      </a>
                    </>
                  )}
                  {provider === 'openai' && (
                    <>
                      Get your key at{' '}
                      <a
                        href="https://platform.openai.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        platform.openai.com
                      </a>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={isCreating || !title.trim() || !apiKey.trim()}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-lg flex items-center gap-2 transition-all shadow-lg"
          >
            <Sparkles size={18} />
            {isCreating ? 'Creating...' : 'Create Story'}
          </button>
        </div>
      </div>
    </div>
  );
}
