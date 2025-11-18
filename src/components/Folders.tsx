import React, { useState, useEffect } from 'react';
import { Plus, Folder, Lock, Globe, ChevronRight, Users } from 'lucide-react';
import { folderService } from '../services/folderService';
import type { Folder as FolderType, User } from '../types';

interface FoldersProps {
  user: User | null;
  onSelectFolder: (folder: FolderType) => void;
}

function Folders({ user, onSelectFolder }: FoldersProps) {
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDesc, setNewFolderDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'owned' | 'shared'>('all');

  const fetchFolders = async () => {
    if (!user) {
      setFolders([]);
      setLoading(false);
      return;
    }

    try {
      const data = await folderService.getUserFolders(user.id);
      setFolders(data);
    } catch (error: any) {
      console.error('Error fetching folders:', error);
      alert('Failed to load folders: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, [user]);

  const createFolder = async () => {
    if (!user || !newFolderName.trim()) {
      alert('Please enter a folder name');
      return;
    }

    setCreating(true);
    try {
      await folderService.createFolder(newFolderName.trim(), user.id, {
        description: newFolderDesc.trim() || undefined,
        isPublic
      });

      setNewFolderName('');
      setNewFolderDesc('');
      setIsPublic(false);
      await fetchFolders();
    } catch (error: any) {
      console.error('Error creating folder:', error);
      alert('Failed to create folder: ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  const filteredFolders = folders.filter(folder => {
    if (filter === 'owned') return folder.owner_id === user?.id;
    if (filter === 'shared') return folder.owner_id !== user?.id;
    return true;
  });

  // Group folders by parent
  const rootFolders = filteredFolders.filter(f => !f.parent_folder_id);
  const subfolderMap = new Map<string, FolderType[]>();
  filteredFolders.forEach(folder => {
    if (folder.parent_folder_id) {
      const existing = subfolderMap.get(folder.parent_folder_id) || [];
      subfolderMap.set(folder.parent_folder_id, [...existing, folder]);
    }
  });

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="mt-2 text-gray-600">Loading folders...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center text-gray-500">
        <Lock size={48} className="mx-auto mb-4 text-gray-400" />
        <p className="text-xl font-semibold">Log in to manage folders</p>
        <p className="mt-2">Create and organize your document collections</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-3xl font-bold mb-2">My Folders</h2>
        <p className="text-gray-600">Organize your documents into folders and subfolders</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 border-b">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 font-medium transition ${
            filter === 'all'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          All Folders ({folders.length})
        </button>
        <button
          onClick={() => setFilter('owned')}
          className={`px-4 py-2 font-medium transition ${
            filter === 'owned'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Owned ({folders.filter(f => f.owner_id === user.id).length})
        </button>
        <button
          onClick={() => setFilter('shared')}
          className={`px-4 py-2 font-medium transition ${
            filter === 'shared'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Shared with me ({folders.filter(f => f.owner_id !== user.id).length})
        </button>
      </div>

      {/* Create new folder */}
      <div className="mb-6 p-6 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
        <h3 className="font-semibold mb-4 text-lg">Create New Folder</h3>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Folder name *"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            maxLength={100}
          />
          <textarea
            placeholder="Description (optional)"
            value={newFolderDesc}
            onChange={(e) => setNewFolderDesc(e.target.value)}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            rows={2}
            maxLength={500}
          />
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="flex items-center gap-2">
                {isPublic ? <Globe size={16} /> : <Lock size={16} />}
                {isPublic ? 'Public (anyone can view)' : 'Private (only you and invited users)'}
              </span>
            </label>
          </div>
          <button
            onClick={createFolder}
            disabled={!newFolderName.trim() || creating}
            className="w-full p-3 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition flex items-center justify-center gap-2 font-medium"
          >
            {creating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Creating...
              </>
            ) : (
              <>
                <Plus size={18} /> Create Folder
              </>
            )}
          </button>
        </div>
      </div>

      {/* Folders list */}
      {filteredFolders.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-lg">
          <Folder size={64} className="mx-auto mb-4 text-gray-400" />
          <p className="text-xl text-gray-600 font-semibold">No folders yet</p>
          <p className="mt-2 text-gray-500">
            {filter === 'shared'
              ? "You haven't been invited to any folders"
              : 'Create your first folder above to get started'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rootFolders.map((folder) => (
            <FolderCard
              key={folder.id}
              folder={folder}
              subfolders={subfolderMap.get(folder.id) || []}
              isOwner={folder.owner_id === user?.id}
              onSelectFolder={onSelectFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Folder card component
interface FolderCardProps {
  folder: FolderType;
  subfolders: FolderType[];
  isOwner: boolean;
  onSelectFolder: (folder: FolderType) => void;
  level?: number;
}

function FolderCard({ folder, subfolders, isOwner, onSelectFolder, level = 0 }: FolderCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`${level > 0 ? 'ml-8' : ''}`}>
      <button
        onClick={() => onSelectFolder(folder)}
        className="w-full p-5 border rounded-lg bg-white hover:bg-blue-50 hover:border-blue-500 transition text-left shadow-sm group"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <Folder size={24} className="text-blue-600 mt-1 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg mb-1 truncate">{folder.name}</h3>
              {folder.description && (
                <p className="text-sm text-gray-600 mb-2 line-clamp-2">{folder.description}</p>
              )}
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                    folder.is_public
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {folder.is_public ? (
                    <>
                      <Globe size={12} /> Public
                    </>
                  ) : (
                    <>
                      <Lock size={12} /> Private
                    </>
                  )}
                </span>
                {!isOwner && (
                  <span className="text-xs px-2 py-1 rounded bg-purple-100 text-purple-700 flex items-center gap-1">
                    <Users size={12} /> Shared with you
                  </span>
                )}
                <span className="text-xs text-gray-500">
                  {folder.document_count} {folder.document_count === 1 ? 'document' : 'documents'}
                </span>
                {subfolders.length > 0 && (
                  <span className="text-xs text-gray-500">
                    {subfolders.length} {subfolders.length === 1 ? 'subfolder' : 'subfolders'}
                  </span>
                )}
              </div>
            </div>
          </div>
          {subfolders.length > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              className="ml-2 p-1 hover:bg-gray-200 rounded transition"
            >
              <ChevronRight
                size={20}
                className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              />
            </button>
          )}
        </div>
      </button>

      {/* Render subfolders */}
      {isExpanded && subfolders.length > 0 && (
        <div className="mt-2 space-y-2">
          {subfolders.map((subfolder) => (
            <FolderCard
              key={subfolder.id}
              folder={subfolder}
              subfolders={[]}
              isOwner={isOwner}
              onSelectFolder={onSelectFolder}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Folders;