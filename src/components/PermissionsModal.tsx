import React, { useState, useEffect } from 'react';
import { X, Trash2, Shield, Eye, Edit, Crown } from 'lucide-react';
import { folderService } from '../services/folderService';
import type { FolderPermission, PermissionLevel } from '../types';

interface PermissionsModalProps {
  folderId: string;
  onClose: () => void;
}

function PermissionsModal({ folderId, onClose }: PermissionsModalProps) {
  const [permissions, setPermissions] = useState<FolderPermission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPermissions();
  }, [folderId]);

  const fetchPermissions = async () => {
    try {
      const data = await folderService.getFolderPermissions(folderId);
      setPermissions(data.filter(p => p.status === 'accepted'));
    } catch (error: any) {
      console.error('Error fetching permissions:', error);
      alert('Failed to load permissions: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeAccess = async (permissionId: string) => {
    if (!confirm('Are you sure you want to revoke this user\'s access?')) return;

    try {
      await folderService.revokePermission(permissionId, folderId, ''); // userId will be from auth
      await fetchPermissions();
    } catch (error: any) {
      alert('Failed to revoke access: ' + error.message);
    }
  };

  const getPermissionIcon = (level: PermissionLevel) => {
    switch (level) {
      case 'admin':
        return <Crown size={16} className="text-yellow-600" />;
      case 'editor':
        return <Edit size={16} className="text-blue-600" />;
      case 'viewer':
        return <Eye size={16} className="text-gray-600" />;
    }
  };

  const getPermissionBadge = (level: PermissionLevel) => {
    const colors = {
      admin: 'bg-yellow-100 text-yellow-800',
      editor: 'bg-blue-100 text-blue-800',
      viewer: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${colors[level]}`}>
        {getPermissionIcon(level)}
        {level.charAt(0).toUpperCase() + level.slice(1)}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Shield size={24} /> Manage Access
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">Loading permissions...</p>
            </div>
          ) : permissions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Shield size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="text-lg">No additional users have access</p>
              <p className="mt-2 text-sm">Use "Invite Users" to share this folder</p>
            </div>
          ) : (
            <div className="space-y-3">
              {permissions.map((permission) => (
                <div
                  key={permission.id}
                  className="border rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <p className="font-semibold">{permission.user_email}</p>
                        {getPermissionBadge(permission.permission_level)}
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {permission.can_add_documents && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded">
                            Add docs
                          </span>
                        )}
                        {permission.can_remove_documents && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 rounded">
                            Remove docs
                          </span>
                        )}
                        {permission.can_manage_subfolders && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded">
                            Manage subfolders
                          </span>
                        )}
                        {permission.can_change_visibility && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
                            Change visibility
                          </span>
                        )}
                        {permission.can_invite_users && (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded">
                            Invite users
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        Granted by {permission.granted_by_email} on{' '}
                        {new Date(permission.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRevokeAccess(permission.id)}
                      className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Revoke access"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t p-4 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full p-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default PermissionsModal;