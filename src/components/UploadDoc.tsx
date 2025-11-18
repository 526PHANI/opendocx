import React, { useState, useEffect } from 'react';
import { Upload, Check } from 'lucide-react';
import { supabase } from '../Supabase';

function UploadDoc({ user, onUploadSuccess }) {
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');

  // Debug logging
  useEffect(() => {
    console.log('=== UploadDoc Debug ===');
    console.log('User:', user);
    console.log('User exists:', !!user);
    console.log('File:', file);
    console.log('Title:', title);
    console.log('Uploading:', uploading);
    console.log('Button should be disabled:', !file || !title || uploading);
    console.log('=====================');
  }, [user, file, title, uploading]);

  const uploadDoc = async () => {
    console.log('uploadDoc called');
    if (!file || !title || !user) {
      alert('Please provide title and file.');
      return;
    }
    if (file.type !== 'application/pdf') {
      alert('Only PDFs allowed.');
      return;
    }
    setUploading(true);
    try {
      const fileName = `${Date.now()}-${file.name}`;
      const filePath = `${user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase
        .from('documents')
        .insert([{ title, uploaded_by: user.id, file_path: filePath, is_public: true }]);
      if (insertError) throw insertError;
      alert('Uploaded successfully!');
      setFile(null);
      setTitle('');
      if (onUploadSuccess) onUploadSuccess();
    } catch (error) {
      alert('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    console.log('UploadDoc: No user, showing login message');
    return (
      <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center text-gray-500">
        Log in to upload documents
      </div>
    );
  }

  console.log('UploadDoc: Rendering upload form for user:', user.email);

  return (
    <div className="p-4 bg-white border rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">Upload Document</h2>
      <input
        type="text"
        placeholder="Document Title"
        value={title}
        onChange={(e) => {
          console.log('Title changed:', e.target.value);
          setTitle(e.target.value);
        }}
        className="w-full p-3 border rounded-lg mb-3 focus:ring-2 focus:ring-blue-500 outline-none"
      />
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => {
          const selectedFile = e.target.files?.[0] || null;
          console.log('File selected:', selectedFile);
          setFile(selectedFile);
        }}
        className="w-full mb-3 p-2 border rounded-lg"
        disabled={uploading}
      />
      <button
        onClick={uploadDoc}
        disabled={!file || !title || uploading}
        className="w-full p-3 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition flex items-center justify-center gap-2"
      >
        {uploading ? (
          <>
            <Check size={16} className="animate-spin" /> Uploading...
          </>
        ) : (
          <>
            <Upload size={16} /> Upload PDF
          </>
        )}
      </button>
      <div className="mt-2 text-xs text-gray-500">
        Debug: User={user ? '✓' : '✗'} | File={file ? '✓' : '✗'} | Title={title ? '✓' : '✗'}
      </div>
    </div>
  );
}

export default UploadDoc;