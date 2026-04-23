// ===========================================
// Modal Component
// ===========================================
// A generic modal dialog that can wrap any content.
// Clicking outside the modal or pressing the X button closes it.

import { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const Modal = ({ isOpen, onClose, title, children }: ModalProps) => {
  // Don't render anything if the modal is closed
  if (!isOpen) return null;

  return (
    // Backdrop: dark overlay behind the modal
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose} // Close when clicking the backdrop
    >
      {/* Modal content: stop click propagation so clicking inside doesn't close */}
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: title + close button */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body: whatever content is passed as children */}
        {children}
      </div>
    </div>
  );
};

export default Modal;
