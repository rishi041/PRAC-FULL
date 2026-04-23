// ===========================================
// File Upload Modal Component
// ===========================================
// Modal with drag-and-drop file upload and progress bar.

import { useState, useRef, DragEvent } from 'react';
import { Upload } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { useFileUpload } from '../../hooks/useFileUpload';

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void; // Called after successful upload to refresh the list
}

const FileUploadModal = ({ isOpen, onClose, onUploadSuccess }: FileUploadModalProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile, isUploading, progress } = useFileUpload();

  // Handle file selection (from click or drag-and-drop)
  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
  };

  // Handle file input change (when user clicks "browse")
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  // Drag-and-drop event handlers
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  // Upload the selected file
  const handleUpload = async () => {
    if (!selectedFile) return;

    const success = await uploadFile(selectedFile);
    if (success) {
      setSelectedFile(null);
      onUploadSuccess(); // Refresh the document list
      onClose();         // Close the modal
    }
  };

  // Reset state when modal closes
  const handleClose = () => {
    if (!isUploading) {
      setSelectedFile(null);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Upload Document">
      {/* Drag-and-drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragOver
            ? 'border-blue-500 bg-blue-50'  // Highlight when dragging over
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <Upload className="mx-auto h-10 w-10 text-gray-400 mb-3" />

        {selectedFile ? (
          // Show selected file name
          <div>
            <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
            <p className="text-xs text-gray-500 mt-1">
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        ) : (
          // Show upload instructions
          <div>
            <p className="text-sm text-gray-600">
              <span className="text-blue-600 font-medium">Click to browse</span> or drag and drop
            </p>
            <p className="text-xs text-gray-500 mt-1">
              PDF, PNG, JPG, GIF, DOC, DOCX (max 10MB)
            </p>
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg,.gif,.doc,.docx"
          onChange={handleInputChange}
        />
      </div>

      {/* Progress bar (shown during upload) */}
      {isUploading && (
        <div className="mt-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Uploading...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <Button variant="ghost" onClick={handleClose} disabled={isUploading}>
          Cancel
        </Button>
        <Button
          onClick={handleUpload}
          disabled={!selectedFile}
          isLoading={isUploading}
        >
          Upload
        </Button>
      </div>
    </Modal>
  );
};

export default FileUploadModal;
