import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { forgotPasswordSchema } from '../../utils/validators';
import { authService } from '../../services/authService';
import { FormField } from '../../components/forms/FormField';
import { Button } from '../../components/ui/Button';

export function ForgotPasswordPage() {
  const [sentResult, setSentResult] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values) => {
    const res = await authService.forgotPassword(values);
    setSentResult(res);
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h2 className="text-xl font-bold text-ink-primary">Reset your password</h2>
      <p className="text-xs text-ink-secondary mt-1">
        Enter the email associated with your IFRMS account to receive a reset link.
      </p>

      {sentResult ? (
        <div className="mt-5 rounded-xl border border-status-success/30 bg-status-success/10 p-4 space-y-2">
          <div className="flex items-center gap-2 text-status-success font-semibold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Reset Request Processed
          </div>
          <p className="text-xs text-ink-primary">{sentResult.message}</p>
          {sentResult.data?.resetTokenPreview && (
            <p className="text-xs text-ink-secondary">
              Demo Token: <code className="font-mono font-semibold text-primary">{sentResult.data.resetTokenPreview}</code>
            </p>
          )}
          <Link to="/reset-password" className="inline-block text-xs font-semibold text-primary hover:underline pt-1">
            Proceed to Reset Password &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <FormField label="Email address" required error={errors.email?.message}>
            <input type="email" className="input-base" placeholder="you@organisation.org" {...register('email')} />
          </FormField>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Send Reset Instructions
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-ink-secondary">
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
