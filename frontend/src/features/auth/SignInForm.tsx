import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ADMIN_ROUTES, MAYOR_ROUTES, ROUTES } from '../../routes';
import { describeApiError } from '../../services/api';
import { AuthCheckbox, PasswordInput, PrimaryButton, TextInput } from './components/AuthFields';
import { AuthHeading } from './components/AuthChrome';
import { signIn } from './session';
import { emailError } from './validation';

interface SignInErrors {
  email?: string;
  password?: string;
}

/**
 * SINAG / Sign In form (Figma 259:2352), wired to POST /api/auth/login.
 */
export function SignInForm({ notice }: { notice?: string }) {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [errors, setErrors] = useState<SignInErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: SignInErrors = {};
    const emailProblem = emailError(email);
    if (emailProblem) next.email = emailProblem;
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    setAuthError(null);
    if (Object.keys(next).length > 0 || submitting) return;
    setSubmitting(true);
    try {
      const signed = await signIn(email, password, remember);
      const fallback =
        signed.role === 'ADMIN'
          ? ADMIN_ROUTES.dashboard
          : signed.role === 'MAYOR'
            ? MAYOR_ROUTES.dashboard
            : ROUTES.dashboard;
      void navigate(from ?? fallback, { replace: true });
    } catch (error) {
      setAuthError(describeApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex w-full flex-col gap-form-row">
      <AuthHeading title="Sign in to SINAG" subtitle="Enter your official DRRMO credentials to continue" />
      {notice && (
        <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-row-x py-row-y type-subtitle text-success-deep">
          {notice}
        </p>
      )}
      {authError && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-row-x py-row-y type-subtitle text-danger">
          {authError}
        </p>
      )}
      <TextInput
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="j.delacruz@tabaco.gov.ph"
        value={email}
        onChange={(value) => {
          setEmail(value);
          // Once a message shows, it updates while typing so a fix clears it.
          if (errors.email) setErrors((prev) => ({ ...prev, email: emailError(value) }));
        }}
        onBlur={() => email.trim() && setErrors((prev) => ({ ...prev, email: emailError(email) }))}
        error={errors.email}
      />
      <PasswordInput
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={setPassword}
        error={errors.password}
      />
      <div className="flex items-center justify-between">
        <AuthCheckbox checked={remember} onChange={setRemember} size="md" className="items-center">
          Remember me
        </AuthCheckbox>
        <button
          type="button"
          aria-expanded={showReset}
          onClick={() => setShowReset((prev) => !prev)}
          className="cursor-pointer type-subtitle font-medium text-ink underline decoration-from-font underline-offset-2 hover:opacity-80"
        >
          Forgot password?
        </button>
      </div>
      {/* No password reset flow on the backend yet. */}
      {showReset && (
        <p className="type-caption text-auth-muted">
          Contact your barangay DRRM office to reset your password.
        </p>
      )}
      <PrimaryButton>{submitting ? 'Signing in…' : 'Sign In'}</PrimaryButton>
    </form>
  );
}
