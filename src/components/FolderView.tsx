import React, { useState, useEffect } from 'react';
import {
  Download,
  ArrowLeft,
  Settings,
  Plus,
  Trash2,
  Users,
  FolderPlus,
  Globe,
  Lock,
  Activity,
  ChevronRight
} from 'lucide-react';
import { folderService } from '../services/folderService';
import { supabase } from '../Supabase';
import type { Folder, FolderDocument, User, FolderPathItem } from '../types';
import PermissionsModal from './PermissionsModal';
import AddToFolderModal from './AddToFolderModal';
import InviteUserModal from './InviteUserModal';
import CreateSubfolderModal from './CreateSubfolderModal';
import ActivityLog from './ActivityLog';

interface FolderViewProps {
  folderId: string;
  userId: string;
  onBack: () => void;
  onNavigateToFolder: (folderId: string) => void;
}

function FolderView({ folderId, userId, onBack, onNavigateToFolder }: FolderViewProps) {
  const [folder, setFolder] = useState<Folder | null>(null);
  const [docs, setDocs] = useState<FolderDocument[]>([]);
  const [subfolders, setSubfolders] = useState<Folder[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<FolderPathItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [userPermissions, setUserPermissions] = useState<any>(null);

  // Modal states
  const [showPermissions, setShowPermissions] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showCreateSubfolder, setShowCreateSubfolder] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderDesc, setFolderDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  const fetchFolderData = async () => {
    setLoading(true);
    try {
      // Fetch folder details
      const folderData = await folderService.getFolderById(folderId);
      setFolder(folderData);
      setFolderName(folderData.name);
      setFolderDesc(folderData.description || '');
      setIsPublic(folderData.is_public);
      setIsOwner(folderData.owner_id === userId);

      // Fetch breadcrumbs
      const pathData = await folderService.getFolderPath(folderId);
      setBreadcrumbs(pathData);

      // Fetch documents
      const docsData = await folderService.getFolderDocuments(folderId);
      setDocs(docsData);

      // Fetch subfolders
      const subfoldersData = await folderService.getSubfolders(folderId);
      setSubfolders(subfoldersData);

      // Check user permissions if not owner
      if (folderData.owner_id !== userId) {
        const permissions = await folderService.getFolderPermissions(folderId);
        const userPerm = permissions.find(p => p.user_id === userId && p.status === 'accepted');
        setUserPermissions(userPerm);
      }
    } catch (error: any) {
      console.error('Error fetching folder:', error);
      alert('Failed to load folder: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolderData();
  }, [folderId, userId]);

  const handleUpdateFolder = async () => {
    if (!folder || !folderName.trim()) return;

    try {
      await folderService.updateFolder(folderId, userId, {
        name: folderName.trim(),
        description: folderDesc.trim() || undefined,
        is_public: isPublic
      });
      setEditMode(false);
      await fetchFolderData();
    } catch (error: any) {
      alert('Failed to update folder: ' + error.message);
    }
  };

  const handleDeleteFolder = async () => {
    if (!confirm('Are you sure you want to delete this folder? All subfolders and document links will be removed.')) {
      return;
    }

    try {
      await folderService.deleteFolder(folderId, userId);
      onBack();
    } catch (error: any) {
      alert('Failed to delete folder: ' + error.message);
    }
  };

  const handleRemoveDocument = async (documentId: string) => {
    if (!confirm('Remove this document from the folder?')) return;

    try {
      await folderService.removeDocumentFromFolder(folderId, documentId, userId);
      await fetchFolderData();
    } catch (error: any) {
      alert('Failed to remove document: ' + error.message);
    }
  };

  const downloadPdf = (filePath: string) => {
    const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
    window.open(data.publicUrl, '_blank');
  };

  const canManage = isOwner || userPermissions?.permission_level === 'admin';
  const canAddDocs = isOwner || userPermissions?.can_add_documents || userPermissions?.permission_level === 'admin';
  const canRemoveDocs = isOwner || userPermissions?.can_remove_documents || userPermissions?.permission_level === 'admin';
  const canManageSubfolders = isOwner || userPermissions?.can_manage_subfolders || userPermissions?.permission_level === 'admin';
  const canInviteUsers = isOwner || userPermissions?.can_invite_users || userPermissions?.permission_level === 'admin';

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="mt-2 text-gray-600">Loading folder...</p>
      </div>
    );
  }

  if (!folder) {
    return (
      <div className="p-8 text-center text-gray-500">
        <p className="text-xl">Folder not found</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 mb-4 text-sm overflow-x-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap"
        >
          <ArrowLeft size={16} /> All Folders
        </button>
        {breadcrumbs.map((item, index) => (
          <React.Fragment key={item.id}>
            <ChevronRight size={16} className="text-gray-400" />
            {index === breadcrumbs.length - 1 ? (
              <span className="text-gray-900 font-medium whitespace-nowrap">{item.name}</span>
            ) : (
              <button
                onClick={() => onNavigateToFolder(item.id)}
                className="text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                {item.name}
              </button>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Folder header */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        {editMode ? (
          <div className="space-y-4">
            <input
              type="text"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              className="w-full text-3xl font-bold p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
              maxLength={100}
            />
            <textarea
              value={folderDesc}
              onChange={(e) => setFolderDesc(e.target.value)}
              placeholder="Add a description..."
              className="w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              rows={3}
              maxLength={500}
            />
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="flex items-center gap-2">
                  {isPublic ? <Globe size={16} /> : <Lock size={16} />}
                  {isPublic ? 'Public' : 'Private'}
                </span>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleUpdateFolder}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Changes
              </button>
              <button
                onClick={() => {
                  setEditMode(false);
                  setFolderName(folder.name);
                  setFolderDesc(folder.description || '');
                  setIsPublic(folder.is_public);
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h2 className="text-3xl font-bold mb-2">{folder.name}</h2>
                {folder.description && (
                  <p className="text-gray-600 mb-3">{folder.description}</p>
                )}
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className={`text-sm px-3 py-1 rounded flex items-center gap-2 ${
                      folder.is_public
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {folder.is_public ? (
                      <>
                        <Globe size={14} /> Public Folder
                      </>
                    ) : (
                      <>
                        <Lock size={14} /> Private Folder
                      </>
                    )}
                  </span>
                  {!isOwner && (
                    <span className="text-sm px-3 py-1 rounded bg-purple-100 text-purple-700">
                      Shared by {folder.owner_email}
                    </span>
                  )}
                  <span className="text-sm text-gray-600">
                    {docs.length} {docs.length === 1 ? 'document' : 'documents'}
                  </span>
                  <span className="text-sm text-gray-600">
                    {subfolders.length} {subfolders.length === 1 ? 'subfolder' : 'subfolders'}
                  </span>
                </div>
              </div>
              {canManage && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditMode(true)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Edit folder"
                  >
                    <Settings size={20} />
                  </button>
                  <button
                    onClick={handleDeleteFolder}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete folder"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 flex-wrap">
              {canAddDocs && (
                <button
                  onClick={() => setShowAddDoc(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                >
                  <Plus size={16} /> Add Documents
                </button>
              )}
              {canManageSubfolders && (
                <button
                  onClick={() => setShowCreateSubfolder(true)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                >
                  <FolderPlus size={16} /> Create Subfolder
                </button>
              )}
              {canInviteUsers && (
                <button
                  onClick={() => setShowInvite(true)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center gap-2"
                >
                  <Users size={16} /> Invite Users
                </button>
              )}
              {canManage && (
                <>
                  <button
                    onClick={() => setShowPermissions(true)}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition flex items-center gap-2"
                  >
                    <Users size={16} /> Manage Access
                  </button>
                  <button
                    onClick={() => setShowActivity(true)}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition flex items-center gap-2"
                  >
                    <Activity size={16} /> Activity Log
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Subfolders */}
      {subfolders.length > 0 && (
        <div className="mb-6">
          <h3 className="text-xl font-bold mb-3">Subfolders</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subfolders.map((subfolder) => (
              <button
                key={subfolder.id}
                onClick={() => onNavigateToFolder(subfolder.id)}
                className="p-4 border rounded-lg bg-white hover:bg-blue-50 hover:border-blue-500 transition text-left shadow-sm"
              >
                <div className="flex items-center gap-2 mb-2">
                  <FolderPlus size={20} className="text-blue-600" />
                  <h4 className="font-bold truncate">{subfolder.name}</h4>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  {subfolder.is_public ? <Globe size={12} /> : <Lock size={12} />}
                  <span>{subfolder.document_count} docs</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Documents */}
      <div>
        <h3 className="text-xl font-bold mb-3">Documents</h3>
        {docs.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-lg">
            <p className="text-xl text-gray-600">No documents in this folder</p>
            {canAddDocs && (
              <p className="mt-2 text-gray-500">Click "Add Documents" to get started</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map((docLink) => {
              const doc = docLink.document;
              if (!doc) return null;

              return (
                <div key={docLink.id} className="border rounded-lg p-5 bg-white shadow-sm">
                  <h4 className="font-bold text-lg mb-2">{doc.title}</h4>
                  {doc.description && (
                    <p className="text-sm text-gray-600 mb-2">{doc.description}</p>
                  )}
                  <p className="text-sm text-gray-600 mb-1">By: {doc.uploaded_email}</p>
                  <p className="text-sm text-gray-500 mb-4">
                    {new Date(doc.upload_date).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => downloadPdf(doc.file_path)}
                      className="flex-1 p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center justify-center gap-2"
                    >
                      <Download size={16} /> Open
                    </button>
                    {canRemoveDocs && (
                      <button
                        onClick={() => handleRemoveDocument(doc.id)}
                        className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                        title="Remove from folder"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {showPermissions && (
        <PermissionsModal
          folderId={folderId}
          onClose={() => {
            setShowPermissions(false);
            fetchFolderData();
          }}
        />
      )}
      {showAddDoc && (
        <AddToFolderModal
          folderId={folderId}
          userId={userId}
          onClose={() => {
            setShowAddDoc(false);
            fetchFolderData();
          }}
        />
      )}
      {showInvite && (
        <InviteUserModal
          folderId={folderId}
          userId={userId}
          onClose={() => {
            setShowInvite(false);
            fetchFolderData();
          }}
        />
      )}
      {showCreateSubfolder && (
        <CreateSubfolderModal
          parentFolderId={folderId}
          userId={userId}
          onClose={() => {
            setShowCreateSubfolder(false);
            fetchFolderData();
          }}
        />
      )}
      {showActivity && (
        <ActivityLog
          folderId={folderId}
          onClose={() => setShowActivity(false)}
        />
      )}
    </div>
  );
}

export default FolderView;