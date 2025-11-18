import React, { useState } from 'react';
import { X, FolderPlus, Globe, Lock } from 'lucide-react';
import { folderService } from '../services/folderService';

interface CreateSubfolderModalProps {
  parentFolderId: string;
  userId: string;
  onClose: () => void;
}

function CreateSubfolderModal({ parentFolderId, userId, onClose }: CreateSubfolderModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      alert('Please enter a subfolder name');
      return;
    }

    setCreating(true);
    try {
      await folderService.createFolder(name.trim(), userId, {
        description: description.trim() || undefined,
        parentFolderId,
        isPublic
      });

      alert('✅ Subfolder created successfully!');
      onClose();
    } catch (error: any) {
      console.error('Error creating subfolder:', error);
      alert('Failed to create subfolder: ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <FolderPlus size={24} /> Create Subfolder
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2">Subfolder Name *</label>
            <input
              type="text"
              placeholder="Enter subfolder name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              maxLength={100}
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">Description (Optional)</label>
            <textarea
              placeholder="Add a description for this subfolder"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 font-medium">
                  {isPublic ? <Globe size={18} /> : <Lock size={18} />}
                  <span>{isPublic ? 'Public Subfolder' : 'Private Subfolder'}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {isPublic
                    ? 'Anyone can view this subfolder and its contents'
                    : 'Only you and invited users can access this subfolder'}
                </p>
              </div>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCreate}
              disabled={!name.trim() || creating}
              className="flex-1 p-3 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition flex items-center justify-center gap-2 font-medium"
            >
              {creating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Creating...
                </>
              ) : (
                <>
                  <FolderPlus size={18} /> Create Subfolder
                </>
              )}
            </button>
            <button
              onClick={onClose}
              disabled={creating}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateSubfolderModal;