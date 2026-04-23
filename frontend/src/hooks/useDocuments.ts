// ===========================================
// useDocuments Hook
// ===========================================
// Custom hook for fetching and managing documents.
// Handles pagination, loading state, and refresh.
//
// USAGE:
//   const { documents, pagination, isLoading, fetchDocuments, deleteDocument } = useDocuments();

import { useState, useCallback } from 'react';
import { documentsApi } from '../api/documents.api';
import type { Document, Pagination } from '../types/document.types';
import { DEFAULT_PAGE, DEFAULT_LIMIT } from '../utils/constants';
import toast from 'react-hot-toast';

export const useDocuments = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: DEFAULT_PAGE,
    limit: DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Fetch documents with pagination
  // useCallback prevents this function from being recreated on every render
  const fetchDocuments = useCallback(async (page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, search?: string) => {
    setIsLoading(true);
    try {
      const response = await documentsApi.list(page, limit, search);
      setDocuments(response.data.data);
      setPagination(response.data.pagination);
    } catch {
      toast.error('Failed to fetch documents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Delete a document and refresh the list
  const deleteDocument = async (id: string) => {
    try {
      await documentsApi.delete(id);
      toast.success('Document deleted');
      // Refresh the current page
      await fetchDocuments(pagination.page, pagination.limit);
    } catch {
      toast.error('Failed to delete document');
    }
  };

  // Download a document
  const downloadDocument = async (id: string, fileName: string) => {
    try {
      const response = await documentsApi.download(id);

      // Create a temporary URL for the blob data
      const url = URL.createObjectURL(response.data);

      // Create a hidden <a> element, set the download URL, and click it
      // This triggers the browser's download dialog
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      // Clean up: remove the element and revoke the URL
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download document');
    }
  };

  return {
    documents,
    pagination,
    isLoading,
    fetchDocuments,
    deleteDocument,
    downloadDocument,
  };
};
