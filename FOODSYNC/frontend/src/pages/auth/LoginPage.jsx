import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, Leaf } from 'lucide-react';
import { loginSchema } from '../../utils/validators';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FormField } from '../../components/forms/FormField';
import { Button } from '../../components/ui/Button';
import appConfig from '../../config/appConfig';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@ifrms.demo', pass: 'Admin@123' },
  { role: 'Donor', email: 'donor@ifrms.demo', pass: 'Donor@123' },
  { role: 'Recipient', email: 'recipient@ifrms.demo', pass: 'Recipient@123' },
  { role: 'Verifier', email: 'verifier@ifrms.demo', pass: 'Verifier@123' },
];

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'admin@ifrms.demo', password: 'Admin@123', rememberMe: true },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await login(values);
      toast.success(`Signed in as ${res.data.user.name}`);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Sign in failed.');
    }
  };

  const fillDemo = (acc) => {
    setValue('email', acc.email, { shouldValidate: true });
    setValue('password', acc.pass, { shouldValidate: true });
    setServerError('');
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <div className="flex items-center gap-2 lg:hidden mb-6">
        <div className="h-8 w-8 rounded-lg bg-primary text-white flex items-center justify-center">
          <Leaf className="h-4 w-4 text-secondary" />
        </div>
        <span className="font-bold text-ink-primary">IFRMS Research Platform</span>
      </div>

      <h2 className="text-xl font-bold text-ink-primary">Sign in to your account</h2>
      <p className="text-xs text-ink-secondary mt-1">
        Access preparation forecasting, surplus governance, and redistribution workflows.
      </p>

      {serverError && (
        <div className="mt-4 rounded-lg border border-status-danger/30 bg-status-danger/10 px-3 py-2.5 text-xs text-status-danger">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <FormField label="Email address" required error={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            placeholder="name@organisation.org"
            className="input-base"
            {...register('email')}
          />
        </FormField>

        <FormField label="Password" required error={errors.password?.message}>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter password"
              className="input-base pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-ink-secondary cursor-pointer">
            <input type="checkbox" className="rounded border-border text-primary" {...register('rememberMe')} />
            Remember session
          </label>
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign In
        </Button>
      </form>

      {appConfig.isMockMode && (
        <div className="mt-6 pt-5 border-t border-border">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary mb-2.5">
            <KeyRound className="h-3.5 w-3.5 text-primary" />
            Quick-Fill Demo Role Accounts
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => fillDemo(acc)}
                className="rounded-lg border border-border bg-background/70 hover:bg-secondary/40 px-2.5 py-2 text-left transition-colors"
              >
                <p className="text-xs font-semibold text-primary">{acc.role}</p>
                <p className="text-[11px] text-ink-secondary truncate">{acc.email}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-5 text-center text-xs text-ink-secondary">
        Need an organisation account?{' '}
        <Link to="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
