// ===========================================
// Dashboard Page
// ===========================================
// The main page for authenticated users.
// Shows their documents with upload, download, delete, and pagination.
//
// This is where everything comes together:
// - useDocuments hook for fetching/managing documents
// - DocumentTable for displaying them
// - FileUploadModal for uploading new ones
// - Pagination for navigating through pages

import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';
import DocumentTable from '../components/documents/DocumentTable';
import PaginationComponent from '../components/documents/Pagination';
import FileUploadModal from '../components/documents/FileUploadModal';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';

const DashboardPage = () => {
  const { documents, pagination, isLoading, fetchDocuments, deleteDocument, downloadDocument } =
    useDocuments();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch documents on component mount
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Search as you type with a 400ms debounce
  // This waits 400ms after the user stops typing before making the API call
  // Prevents flooding the server with a request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDocuments(1, pagination.limit, searchTerm || undefined);
    }, 400);

    // Cleanup: cancel the previous timer if the user types again within 400ms
    return () => clearTimeout(timer);
  }, [searchTerm]); // eslint-disable-line react-hooks/exhaustive-deps

  // Also handle Enter key for immediate search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDocuments(1, pagination.limit, searchTerm || undefined);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    fetchDocuments(page, pagination.limit, searchTerm || undefined);
  };

  // Handle delete with confirmation
  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      deleteDocument(id);
    }
  };

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Documents</h2>
          <p className="text-sm text-gray-500 mt-1">
            Upload, manage, and download your documents
          </p>
        </div>

        {/* Upload button */}
        <Button onClick={() => setIsUploadModalOpen(true)}>
          <Plus size={18} />
          Upload Document
        </Button>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </form>

      {/* Document table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            <DocumentTable
              documents={documents}
              onDownload={downloadDocument}
              onDelete={handleDelete}
            />
            <PaginationComponent
              pagination={pagination}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      {/* Upload modal */}
      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={() => fetchDocuments(1)} // Refresh from page 1 after upload
      />
    </div>
  );
};

export default DashboardPage;
