// ===========================================
// useFileUpload Hook
// ===========================================
// Manages file upload state including progress tracking.
//
// USAGE:
//   const { uploadFile, isUploading, progress } = useFileUpload();

import { useState } from 'react';
import { documentsApi } from '../api/documents.api';
import toast from 'react-hot-toast';

export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Upload a file with progress tracking
  const uploadFile = async (file: File): Promise<boolean> => {
    setIsUploading(true);
    setProgress(0);

    try {
      await documentsApi.upload(file, (percent) => {
        setProgress(percent); // Update progress bar
      });
      toast.success('File uploaded successfully!');
      return true; // Success
    } catch (error: any) {
      const message = error.response?.data?.message || 'Upload failed';
      toast.error(message);
      return false; // Failure
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  return { uploadFile, isUploading, progress };
};
