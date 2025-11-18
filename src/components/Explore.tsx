import React, { useState, useEffect, useCallback } from 'react';
import { Download, Plus } from 'lucide-react';
import { supabase } from '../Supabase';
import AddToFolder from './AddToFolder';

function Explore({ user, onRefresh }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [userFolders, setUserFolders] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const fetchPublicDocs = useCallback(async () => {
    setLoading(true);
    const { data: docsData, error: docsError } = await supabase
      .from('documents')
      .select('id, title, upload_date, file_path, uploaded_by')
      .eq('is_public', true)
      .order('upload_date', { ascending: false });
    if (docsError) {
      alert(docsError.message);
      setLoading(false);
      return;
    }
    const uploaderIds = [...new Set(docsData.map(d => d.uploaded_by).filter(Boolean))];
    let emailMap = {};
    if (uploaderIds.length > 0) {
      const { data: usersData } = await supabase.rpc('get_user_emails', { user_ids: uploaderIds });
      usersData?.forEach(u => (emailMap[u.id] = u.email));
    }
    const merged = docsData.map(d => ({
      ...d,
      uploaded_email: emailMap[d.uploaded_by] || 'Unknown'
    }));
    setDocs(merged);
    setLoading(false);
  }, []);
  const fetchUserFolders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('folders')
      .select('id, name')
      .eq('owner_id', user.id);
    setUserFolders(data || []);
  }, [user]);
useEffect(() => {
  (async () => {
    await fetchPublicDocs();
    await fetchUserFolders();
  })();
}, [fetchPublicDocs, fetchUserFolders,onRefresh]);

  const downloadPdf = (filePath) => {
    const { data } = supabase.storage.from('documents').getPublicUrl(filePath);
    window.open(data.publicUrl, '_blank');
  };
  const openAddToFolderModal = (doc) => {
    setSelectedDoc(doc);
    setShowAddModal(true);
  };
  if (loading) return <div className="p-8 text-center">Loading public documents...</div>;
  return (
    <div className="p-6">
      <h2 className="text-3xl font-bold mb-6">Public Library</h2>
      {docs.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-xl">No public documents yet</p>
          <p className="mt-2">Be the first to upload</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {docs.map((doc) => (
            <div key={doc.id} className="border rounded-lg p-5 bg-white shadow hover:shadow-lg transition">
              <h3 className="font-bold text-lg mb-2">{doc.title}</h3>
              <p className="text-sm text-gray-600 mb-1">By: {doc.uploaded_email}</p>
              <p className="text-sm text-gray-500 mb-4">{new Date(doc.upload_date).toLocaleDateString()}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadPdf(doc.file_path)}
                  className="flex-1 p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center justify-center gap-2"
                >
                  <Download size={16} /> Open
                </button>
                {user && (
                  <button
                    onClick={() => openAddToFolderModal(doc)}
                    className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                    title="Add to folder"
                  >
                    <Plus size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {showAddModal && (
        <AddToFolder
          folders={userFolders}
          document={selectedDoc}
          onClose={() => {
            setShowAddModal(false);
            setSelectedDoc(null);
          }}
        />
      )}
    </div>
  );
}

export default Explore;