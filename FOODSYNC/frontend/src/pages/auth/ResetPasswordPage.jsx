import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '../../utils/validators';
import { authService } from '../../services/authService';
import { useToast } from '../../context/ToastContext';
import { FormField } from '../../components/forms/FormField';
import { Button } from '../../components/ui/Button';

export function ResetPasswordPage() {
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: 'DEMO-RESET-4821' },
  });

  const onSubmit = async (values) => {
    setError('');
    try {
      const res = await authService.resetPassword(values);
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      setError(err?.message || 'Unable to reset password.');
    }
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h2 className="text-xl font-bold text-ink-primary">Set a new password</h2>
      <p className="text-xs text-ink-secondary mt-1">
        Enter your reset token and choose a new password of at least 8 characters.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-status-danger/30 bg-status-danger/10 p-3 text-xs text-status-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        <FormField label="Reset Token" required error={errors.token?.message}>
          <input className="input-base font-mono" {...register('token')} />
        </FormField>
        <FormField label="New Password" required error={errors.password?.message}>
          <input type="password" className="input-base" {...register('password')} />
        </FormField>
        <FormField label="Confirm New Password" required error={errors.confirmPassword?.message}>
          <input type="password" className="input-base" {...register('confirmPassword')} />
        </FormField>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Update Password
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-ink-secondary">
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Return to Sign In
        </Link>
      </p>
    </div>
  );
}
