import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ROUTES } from '../../../constants/routes';
import { AUTH_QUERY_KEY } from '../authContextInstance';
import authService from '../services/authService';
import { validateResetPasswordForm, formatAuthFlowError } from '../authValidation';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import styles from '../components/LoginForm.module.css';

function LockIcon() {
  return (
    <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function ResetPasswordForm({ token }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const hasMalformedToken = !token || token.length < 32;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [invalidTokenMessage, setInvalidTokenMessage] = useState(
    hasMalformedToken ? 'Missing or malformed password reset token.' : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (hasMalformedToken || invalidTokenMessage) {
    return (
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <div className={styles.welcomeBadge}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>Account Recovery</span>
          </div>
          <h1 className={styles.title}>Invalid or expired link</h1>
          <p className={styles.subtitle}>
            This password reset link cannot be used. Request a new link to continue.
          </p>
        </header>

        <div className={styles.alertError} role="alert">
          <svg className={styles.alertIcon} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{invalidTokenMessage || 'Missing or malformed password reset token.'}</span>
        </div>

        <Link to={ROUTES.FORGOT_PASSWORD} className={styles.actionLink}>
          <Button type="button" variant="primary" size="md" fullWidth className={styles.submitButton}>
            Request a new link
          </Button>
        </Link>

        <p className={styles.switchPrompt}>
          Remember your password?
          <Link to={ROUTES.LOGIN} className={styles.switchLink}>
            <span>Back to sign in</span>
            <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
          </Link>
        </p>

        <div className={styles.securityNote}>
          <svg className={styles.securityIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Protected with HttpOnly session cookies &amp; role security</span>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validateResetPasswordForm({ password, confirmPassword });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await authService.resetPassword({ token, password });
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: {
          message: 'Password updated! Please sign in with your new password.',
        },
      });
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      const friendly = formatAuthFlowError(err, 'Could not reset your password. Please try again.');
      if (status === 400 || status === 404 || status === 410) {
        setInvalidTokenMessage(friendly);
      } else if (status === 422) {
        setFieldErrors((prev) => ({ ...prev, password: friendly }));
      } else {
        setSubmitError(friendly);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.formWrapper}>
      <header className={styles.header}>
        <div className={styles.welcomeBadge}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span>Account Recovery</span>
        </div>
        <h1 className={styles.title}>Set a new password</h1>
        <p className={styles.subtitle}>
          Choose a strong password (8–72 characters). Resetting signs out all active sessions.
        </p>
      </header>

      {submitError && (
        <div className={styles.alertError} role="alert">
          <svg className={styles.alertIcon} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldsStack}>
          <Input
            label="New Password"
            id="reset-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="8–72 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: null }));
              if (submitError) setSubmitError(null);
            }}
            error={fieldErrors.password}
            disabled={isSubmitting}
            required
            leftIcon={<LockIcon />}
            rightElement={
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg className={styles.toggleIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                    <line x1="2" x2="22" y1="2" y2="22" />
                  </svg>
                ) : (
                  <svg className={styles.toggleIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            }
          />

          <Input
            label="Confirm New Password"
            id="reset-confirm-password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((p) => ({ ...p, confirmPassword: null }));
              }
              if (submitError) setSubmitError(null);
            }}
            error={fieldErrors.confirmPassword}
            disabled={isSubmitting}
            required
            leftIcon={<LockIcon />}
          />
        </div>

        <Button
          id="reset-submit-btn"
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          isLoading={isSubmitting}
          disabled={isSubmitting}
          className={styles.submitButton}
        >
          Update Password
        </Button>
      </form>

      <p className={styles.switchPrompt}>
        Remember your password?
        <Link to={ROUTES.LOGIN} className={styles.switchLink}>
          <span>Back to sign in</span>
          <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
        </Link>
      </p>

      <div className={styles.securityNote}>
        <svg className={styles.securityIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span>Single-use reset links expire automatically after 1 hour</span>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  return <ResetPasswordForm key={token} token={token} />;
}
