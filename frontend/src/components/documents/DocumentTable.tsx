// ===========================================
// Document Table Component
// ===========================================
// Displays a list of documents in a table format.

import { Download, Trash2 } from 'lucide-react';
import type { Document } from '../../types/document.types';
import { formatFileSize, formatDate } from '../../utils/format';
import EmptyState from '../ui/EmptyState';

interface DocumentTableProps {
  documents: Document[];
  onDownload: (id: string, fileName: string) => void;
  onDelete: (id: string) => void;
  showUser?: boolean; // Show uploader name (for admin view)
}

const DocumentTable = ({ documents, onDownload, onDelete, showUser = false }: DocumentTableProps) => {
  // Show empty state if no documents
  if (documents.length === 0) {
    return (
      <EmptyState
        title="No documents found"
        description="Upload your first document to get started."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Name</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Type</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Size</th>
            {showUser && (
              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Uploaded By</th>
            )}
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => (
            <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50">
              {/* File name */}
              <td className="py-3 px-4">
                <span className="text-sm font-medium text-gray-900 truncate max-w-[200px] block">
                  {doc.fileName}
                </span>
              </td>

              {/* MIME type (shortened) */}
              <td className="py-3 px-4">
                <span className="text-sm text-gray-500">
                  {doc.mimeType.split('/')[1]?.toUpperCase() || doc.mimeType}
                </span>
              </td>

              {/* File size (formatted) */}
              <td className="py-3 px-4">
                <span className="text-sm text-gray-500">{formatFileSize(doc.fileSize)}</span>
              </td>

              {/* Uploader name (admin view only) */}
              {showUser && (
                <td className="py-3 px-4">
                  <span className="text-sm text-gray-500">{doc.user?.name}</span>
                </td>
              )}

              {/* Upload date */}
              <td className="py-3 px-4">
                <span className="text-sm text-gray-500">{formatDate(doc.createdAt)}</span>
              </td>

              {/* Action buttons */}
              <td className="py-3 px-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  {/* Download button */}
                  <button
                    onClick={() => onDownload(doc.id, doc.fileName)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Download"
                  >
                    <Download size={16} />
                  </button>

                  {/* Delete button */}
                  <button
                    onClick={() => onDelete(doc.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DocumentTable;
