// ===========================================
// Input Component
// ===========================================
// Form input with label and error message support.
// Designed to work with React Hook Form.

import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string; // Validation error message from React Hook Form
}

// forwardRef is needed because React Hook Form passes a ref to input elements
// This allows RHF to focus on the first field with an error
const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="space-y-1">
        {/* Label */}
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>

        {/* Input field */}
        <input
          ref={ref}
          className={`w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            error
              ? 'border-red-500 focus:ring-red-500' // Red border when there's an error
              : 'border-gray-300'
          } ${className}`}
          {...props}
        />

        {/* Error message (only shows when there's a validation error) */}
        {error && (
          <p className="text-xs text-red-600">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
