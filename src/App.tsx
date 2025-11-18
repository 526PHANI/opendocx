import React, { useState } from 'react';
import AuthComponent from './components/AuthComponent';
import Explore from './components/Explore';
import Folders from './components/Folders';
import FolderView from './components/FolderView';
import type { User, Folder } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [view, setView] = useState<'explore' | 'folders' | 'folder'>('explore');
  const [refreshKey, setRefreshKey] = useState(0);
  const [folderHistory, setFolderHistory] = useState<string[]>([]);

  const handleUploadSuccess = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleSelectFolder = (folder: Folder) => {
    setSelectedFolder(folder);
    setFolderHistory([folder.id]);
    setView('folder');
  };

  const handleNavigateToFolder = (folderId: string) => {
    setFolderHistory(prev => [...prev, folderId]);
    // In a real app, you'd fetch the folder data here
    // For now, we'll just update the view
  };

  const handleBackToFolders = () => {
    setView('folders');
    setSelectedFolder(null);
    setFolderHistory([]);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <AuthComponent user={user} setUser={setUser} />
     
      {user ? (
        <div className="flex min-h-[calc(100vh-64px)]">
          {/* Sidebar */}
          <nav className="w-64 bg-white shadow-lg p-4 flex flex-col">
            <div className="space-y-2 mb-6">
              <button
                onClick={() => {
                  setView('explore');
                  setSelectedFolder(null);
                }}
                className={`w-full p-3 rounded-lg text-left font-medium transition ${
                  view === 'explore'
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-gray-100'
                }`}
              >
                📚 Explore
              </button>
              <button
                onClick={() => {
                  setView('folders');
                  setSelectedFolder(null);
                }}
                className={`w-full p-3 rounded-lg text-left font-medium transition ${
                  view === 'folders' || view === 'folder'
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-gray-100'
                }`}
              >
                📁 My Folders
              </button>
            </div>

            {/* Upload component in sidebar */}
            <div className="mt-auto">
              <UploadDoc user={user} onUploadSuccess={handleUploadSuccess} />
            </div>
          </nav>
         
          {/* Main content */}
          <main className="flex-1 bg-gray-50 overflow-auto">
            {view === 'explore' && (
              <Explore user={user} onRefresh={refreshKey} />
            )}
            
            {view === 'folders' && (
              <Folders
                user={user}
                onSelectFolder={handleSelectFolder}
              />
            )}
            
            {view === 'folder' && selectedFolder && (
              <FolderView
                folderId={folderHistory[folderHistory.length - 1] || selectedFolder.id}
                userId={user.id}
                onBack={handleBackToFolders}
                onNavigateToFolder={handleNavigateToFolder}
              />
            )}
          </main>
        </div>
      ) : (
        // Public view for non-authenticated users
        <Explore user={null} />
      )}
    </div>
  );
}