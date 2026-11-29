import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { registerSchema } from '../../utils/validators';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FormField } from '../../components/forms/FormField';
import { Button } from '../../components/ui/Button';

export function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'DONOR' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerUser(values);
      toast.success('Account created successfully.');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Registration failed.');
    }
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h2 className="text-xl font-bold text-ink-primary">Create an account</h2>
      <p className="text-xs text-ink-secondary mt-1">
        Register as a Food Provider, Recipient Organisation, or Verifier.
      </p>

      {serverError && (
        <div className="mt-4 rounded-lg border border-status-danger/30 bg-status-danger/10 px-3 py-2 text-xs text-status-danger">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3.5" noValidate>
        <FormField label="Full Name" required error={errors.name?.message}>
          <input className="input-base" placeholder="Dr. Priya Sharma" {...register('name')} />
        </FormField>

        <FormField label="Work Email" required error={errors.email?.message}>
          <input type="email" className="input-base" placeholder="priya@organisation.org" {...register('email')} />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Organisation Name" required error={errors.organisationName?.message}>
            <input className="input-base" placeholder="Community Kitchen Trust" {...register('organisationName')} />
          </FormField>
          <FormField label="Role" required error={errors.role?.message}>
            <select className="input-base" {...register('role')}>
              <option value="DONOR">Food Provider / Donor</option>
              <option value="RECIPIENT">Recipient Organisation</option>
              <option value="VERIFIER">Food Safety Verifier</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </FormField>
        </div>

        <FormField label="Password" required error={errors.password?.message}>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              className="input-base pr-10"
              placeholder="Minimum 8 characters"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <FormField label="Confirm Password" required error={errors.confirmPassword?.message}>
          <input type="password" className="input-base" placeholder="Repeat password" {...register('confirmPassword')} />
        </FormField>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Register Account
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-ink-secondary">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
