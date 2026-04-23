// ===========================================
// Formatting Utilities
// ===========================================
// Helper functions for displaying data in a human-readable format.

/**
 * Convert bytes to a human-readable file size.
 * Example: 1048576 → "1.00 MB"
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const units = ['Bytes', 'KB', 'MB', 'GB'];
  // Find the right unit: 1024 bytes = 1 KB, 1024 KB = 1 MB, etc.
  const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, unitIndex);

  return `${value.toFixed(2)} ${units[unitIndex]}`;
};

/**
 * Format a date string into a readable format.
 * Example: "2024-01-15T10:30:00Z" → "Jan 15, 2024"
 */
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
