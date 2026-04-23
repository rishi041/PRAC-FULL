// ===========================================
// Login Page
// ===========================================
// Login form using React Hook Form + Zod for validation.
//
// REACT HOOK FORM (RHF):
// A library that manages form state efficiently.
// Instead of useState for every field, RHF handles it all with refs.
// This means fewer re-renders and better performance.
//
// ZOD + RHF:
// The zodResolver bridges Zod schemas with React Hook Form.
// When the user submits, Zod validates the data.
// If validation fails, errors are shown on the specific fields.

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';
import { useState } from 'react';

// Zod validation schema for the login form
const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

// Infer TypeScript type from the Zod schema (no need to write a separate interface!)
type LoginForm = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize React Hook Form with Zod validation
  const {
    register,     // Function to connect input fields to RHF
    handleSubmit,  // Wraps our submit handler with validation
    formState: { errors }, // Validation errors for each field
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema), // Use Zod for validation
  });

  // Called when the form is submitted AND validation passes
  const onSubmit = async (data: LoginForm) => {
    setIsSubmitting(true);
    try {
      await login(data);
      navigate('/'); // Redirect to dashboard on success
    } catch (error: any) {
      // Show error from the backend
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Welcome Back</h1>
          <p className="mt-2 text-gray-600">Sign in to your account</p>
        </div>

        {/* Login form card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email field */}
            <Input
              label="Email"
              type="email"
              placeholder="john@example.com"
              error={errors.email?.message}
              {...register('email')} // Connect to RHF
            />

            {/* Password field */}
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              error={errors.password?.message}
              {...register('password')}
            />

            {/* Submit button */}
            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign In
            </Button>
          </form>

          {/* Link to register page */}
          <p className="mt-6 text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
