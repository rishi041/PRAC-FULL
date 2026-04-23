// ===========================================
// Admin Documents Page
// ===========================================
// Shows ALL documents from ALL users (ADMIN only).
// Similar to DashboardPage but uses the admin API endpoint.

import { useEffect, useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { documentsApi } from '../../api/documents.api';
import type { Document, Pagination } from '../../types/document.types';
import DocumentTable from '../../components/documents/DocumentTable';
import PaginationComponent from '../../components/documents/Pagination';
import Spinner from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

const AdminDocumentsPage = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1, limit: 10, total: 0, totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all documents (admin endpoint)
  const fetchDocuments = useCallback(async (page = 1, limit = 10, search?: string) => {
    setIsLoading(true);
    try {
      const response = await adminApi.getAllDocuments(page, limit, search);
      setDocuments(response.data.data);
      setPagination(response.data.pagination);
    } catch {
      toast.error('Failed to fetch documents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDocuments(1, pagination.limit, searchTerm || undefined);
  };

  const handlePageChange = (page: number) => {
    fetchDocuments(page, pagination.limit, searchTerm || undefined);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await documentsApi.delete(id);
        toast.success('Document deleted');
        fetchDocuments(pagination.page, pagination.limit, searchTerm || undefined);
      } catch {
        toast.error('Failed to delete document');
      }
    }
  };

  const handleDownload = async (id: string, fileName: string) => {
    try {
      const response = await documentsApi.download(id);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download document');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">All Documents</h2>
        <p className="text-sm text-gray-500 mt-1">
          Documents from all users ({pagination.total} total)
        </p>
      </div>

      {/* Search */}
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

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            <DocumentTable
              documents={documents}
              onDownload={handleDownload}
              onDelete={handleDelete}
              showUser // Show uploader name for admin view
            />
            <PaginationComponent
              pagination={pagination}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDocumentsPage;
