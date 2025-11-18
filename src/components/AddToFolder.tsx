import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../Supabase';

function AddToFolder({ folders, document, onClose }) {
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [adding, setAdding] = useState(false);
  const addToFolder = async () => {
    if (!selectedFolderId) return;
    setAdding(true);
    const { data: { user } } = await supabase.auth.getUser();
   
    const { error } = await supabase
      .from('folder_documents')
      .insert([{
        folder_id: selectedFolderId,
        document_id: document.id,
        added_by: user.id
      }]);
    setAdding(false);
    if (error) {
      alert('❌ ' + error.message);
    } else {
      alert('✅ Added to folder!');
      onClose();
    }
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">Add to Folder</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>
       
        <p className="text-gray-600 mb-4">Document: <strong>{document.title}</strong></p>
        {folders.length === 0 ? (
          <p className="text-gray-500 mb-4">You don't have any folders yet. Create one first!</p>
        ) : (
          <select
            value={selectedFolderId}
            onChange={(e) => setSelectedFolderId(e.target.value)}
            className="w-full p-3 border rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">Select Folder</option>
            {folders.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        )}
        <div className="flex gap-2">
          <button
            onClick={addToFolder}
            disabled={!selectedFolderId || adding}
            className="flex-1 p-3 bg-blue-600 text-white rounded-lg disabled:opacity-50 hover:bg-blue-700 transition"
          >
            {adding ? 'Adding...' : 'Add'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 p-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddToFolder;