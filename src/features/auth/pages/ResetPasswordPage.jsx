import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import authService from '../services/authService';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import { getErrorMessage } from '../../../utils/errorHandler';
import styles from '../components/RegisterForm.module.css';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = (searchParams.get('token') || '').trim();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!token || token.length < 32) {
    return (
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <div className={styles.startBadge}>
            <span>Account Recovery</span>
          </div>
          <h1 className={styles.title}>Invalid reset link</h1>
          <p className={styles.subtitle}>
            This password reset link is invalid or incomplete. Request a new link to continue.
          </p>
        </header>

        <div className={styles.alertError} role="alert">
          <span>Missing or malformed password reset token.</span>
        </div>

        <Link to={ROUTES.FORGOT_PASSWORD} style={{ textDecoration: 'none', display: 'block' }}>
          <Button type="button" variant="primary" size="md" fullWidth className={styles.submitButton}>
            Request a New Reset Link
          </Button>
        </Link>
      </div>
    );
  }

  const validateForm = () => {
    const errors = {};
    if (!password) {
      errors.password = 'New password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (password.length > 72) {
      errors.password = 'Password must be at most 72 characters.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await authService.resetPassword({ token, password });
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: {
          message: 'Password updated! Please sign in with your new password.',
        },
      });
    } catch (err) {
      setSubmitError(getErrorMessage(err) || 'Could not reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.formWrapper}>
      <header className={styles.header}>
        <div className={styles.startBadge}>
          <span>Account Recovery</span>
        </div>
        <h1 className={styles.title}>Set a new password</h1>
        <p className={styles.subtitle}>
          Choose a strong password (8–72 characters). Resetting your password signs out all active sessions.
        </p>
      </header>

      {submitError && (
        <div className={styles.alertError} role="alert">
          <svg className={styles.alertIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
            <line x1="12" x2="12.01" y1="16" y2="16" />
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
            rightElement={
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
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
        Need a new link?
        <Link to={ROUTES.FORGOT_PASSWORD} className={styles.switchLink}>
          <span>Request again</span>
          <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
        </Link>
      </p>
    </div>
  );
}
