import React, { useState, useEffect } from 'react';
import { X, Activity, Clock } from 'lucide-react';
import { folderService } from '../services/folderService';
import type { FolderActivity } from '../types';

interface ActivityLogProps {
  folderId: string;
  onClose: () => void;
}

function ActivityLog({ folderId, onClose }: ActivityLogProps) {
  const [activities, setActivities] = useState<FolderActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [folderId]);

  const fetchActivities = async () => {
    try {
      const data = await folderService.getFolderActivity(folderId);
      setActivities(data);
    } catch (error: any) {
      console.error('Error fetching activity:', error);
      alert('Failed to load activity: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (action: string) => {
    // You can customize icons based on action type
    return <Activity size={16} className="text-blue-600" />;
  };

  const getActivityDescription = (activity: FolderActivity) => {
    const details = activity.details || {};

    switch (activity.action) {
      case 'folder_created':
        return 'created this folder';
      case 'folder_updated':
        return 'updated folder settings';
      case 'document_added':
        return 'added a document';
      case 'document_removed':
        return 'removed a document';
      case 'user_invited':
        return `invited ${details.invitee_email || 'a user'}`;
      case 'invitation_accepted':
        return 'accepted an invitation';
      case 'permission_revoked':
        return 'revoked user access';
      default:
        return activity.action.replace(/_/g, ' ');
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-2xl font-bold flex items-center gap-2">
            <Activity size={24} /> Activity Log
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
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">Loading activity...</p>
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Activity size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="text-lg">No activity yet</p>
              <p className="mt-2 text-sm">Activities will appear here as actions are performed</p>
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>

              {/* Activity items */}
              <div className="space-y-4">
                {activities.map((activity, index) => (
                  <div key={activity.id} className="relative pl-12">
                    {/* Timeline dot */}
                    <div className="absolute left-2 top-2 w-4 h-4 rounded-full bg-blue-600 border-4 border-white"></div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {activity.user_email}
                          </span>
                          <span className="text-gray-600">
                            {getActivityDescription(activity)}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500 flex items-center gap-1 whitespace-nowrap">
                          <Clock size={12} />
                          {formatTimeAgo(activity.created_at)}
                        </span>
                      </div>

                      {activity.details && Object.keys(activity.details).length > 0 && (
                        <div className="mt-2 text-sm text-gray-600 bg-white p-2 rounded border">
                          {Object.entries(activity.details).map(([key, value]) => (
                            <div key={key}>
                              <span className="font-medium">{key.replace(/_/g, ' ')}:</span>{' '}
                              {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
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

export default ActivityLog;