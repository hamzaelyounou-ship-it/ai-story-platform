import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, X } from 'lucide-react';
import { supabase, WorldInfo } from '../lib/supabase';

interface LorebookProps {
  storyId: string;
  onClose: () => void;
}

type CategoryType = 'world_rule' | 'character' | 'power_system' | 'location' | 'custom';

export default function Lorebook({ storyId, onClose }: LorebookProps) {
  const [worldInfo, setWorldInfo] = useState<WorldInfo[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    category: 'world_rule' as CategoryType,
    name: '',
    description: '',
    keywords: '',
    priority: 5,
  });

  useEffect(() => {
    loadWorldInfo();
  }, [storyId]);

  const loadWorldInfo = async () => {
    const { data, error } = await supabase
      .from('world_info')
      .select('*')
      .eq('story_id', storyId)
      .order('priority', { ascending: false });

    if (!error && data) {
      setWorldInfo(data);
    }
  };

  const handleSave = async () => {
    const keywordsArray = formData.keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    if (editingId) {
      await supabase
        .from('world_info')
        .update({
          category: formData.category,
          name: formData.name,
          description: formData.description,
          keywords: keywordsArray,
          priority: formData.priority,
        })
        .eq('id', editingId);
    } else {
      await supabase.from('world_info').insert({
        story_id: storyId,
        category: formData.category,
        name: formData.name,
        description: formData.description,
        keywords: keywordsArray,
        priority: formData.priority,
      });
    }

    setIsCreating(false);
    setEditingId(null);
    setFormData({
      category: 'world_rule',
      name: '',
      description: '',
      keywords: '',
      priority: 5,
    });
    loadWorldInfo();
  };

  const handleEdit = (info: WorldInfo) => {
    setEditingId(info.id);
    setIsCreating(true);
    setFormData({
      category: info.category,
      name: info.name,
      description: info.description,
      keywords: info.keywords.join(', '),
      priority: info.priority,
    });
  };

  const handleDelete = async (id: string) => {
    await supabase.from('world_info').delete().eq('id', id);
    loadWorldInfo();
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingId(null);
    setFormData({
      category: 'world_rule',
      name: '',
      description: '',
      keywords: '',
      priority: 5,
    });
  };

  const getCategoryColor = (category: CategoryType) => {
    const colors = {
      world_rule: 'bg-blue-600',
      character: 'bg-green-600',
      power_system: 'bg-red-600',
      location: 'bg-yellow-600',
      custom: 'bg-gray-600',
    };
    return colors[category];
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Lorebook & World Info</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!isCreating && (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full mb-6 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Plus size={20} />
              Add New Entry
            </button>
          )}

          {isCreating && (
            <div className="mb-6 p-6 bg-gray-800 rounded-lg border border-gray-700">
              <h3 className="text-lg font-semibold text-white mb-4">
                {editingId ? 'Edit Entry' : 'New Entry'}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as CategoryType })
                    }
                    className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="world_rule">World Rule</option>
                    <option value="character">Character</option>
                    <option value="power_system">Power System</option>
                    <option value="location">Location</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Magic System, Main Character, etc."
                    className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detailed description of this element..."
                    rows={6}
                    className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.keywords}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    placeholder="magic, spell, power, etc."
                    className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Priority (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleSave}
                    disabled={!formData.name || !formData.description}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <Save size={18} />
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {worldInfo.map((info) => (
              <div
                key={info.id}
                className="p-5 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 ${getCategoryColor(
                        info.category
                      )} text-white text-xs font-semibold rounded-full`}
                    >
                      {info.category.replace('_', ' ').toUpperCase()}
                    </span>
                    <h3 className="text-lg font-semibold text-white">{info.name}</h3>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(info)}
                      className="px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(info.id)}
                      className="p-1 text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <p className="text-gray-300 mb-3 leading-relaxed">{info.description}</p>

                {info.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {info.keywords.map((keyword, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                )}

                <div className="text-xs text-gray-500">Priority: {info.priority}/10</div>
              </div>
            ))}

            {worldInfo.length === 0 && !isCreating && (
              <div className="text-center py-12 text-gray-500">
                <p>No world info entries yet.</p>
                <p className="text-sm mt-2">
                  Add entries to define your world's rules, characters, and power systems.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
