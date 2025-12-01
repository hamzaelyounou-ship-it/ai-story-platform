import { useState } from 'react';
import StoryList from './components/StoryList';
import StoryEditor from './components/StoryEditor';
import CreateStory from './components/CreateStory';
import Lorebook from './components/Lorebook';
import StorySettings from './components/StorySettings';

type View = 'list' | 'editor';

function App() {
  const [view, setView] = useState<View>('list');
  const [currentStoryId, setCurrentStoryId] = useState<string | null>(null);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [showLorebook, setShowLorebook] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const handleSelectStory = (storyId: string) => {
    setCurrentStoryId(storyId);
    setView('editor');
  };

  const handleCreateStory = () => {
    setShowCreateStory(true);
  };

  const handleStoryCreated = (storyId: string) => {
    setShowCreateStory(false);
    setCurrentStoryId(storyId);
    setView('editor');
  };


  return (
    <div className="min-h-screen">
      {view === 'list' && (
        <StoryList onSelectStory={handleSelectStory} onCreateStory={handleCreateStory} />
      )}

      {view === 'editor' && currentStoryId && (
        <>
          <StoryEditor
            storyId={currentStoryId}
            onOpenLorebook={() => setShowLorebook(true)}
            onOpenSettings={() => setShowSettings(true)}
          />

          {showLorebook && (
            <Lorebook storyId={currentStoryId} onClose={() => setShowLorebook(false)} />
          )}

          {showSettings && (
            <StorySettings storyId={currentStoryId} onClose={() => setShowSettings(false)} />
          )}
        </>
      )}

      {showCreateStory && (
        <CreateStory onClose={() => setShowCreateStory(false)} onCreated={handleStoryCreated} />
      )}
    </div>
  );
}

export default App;
