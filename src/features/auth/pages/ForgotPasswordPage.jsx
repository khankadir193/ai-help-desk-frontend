import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import authService from '../services/authService';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import { getErrorMessage } from '../../../utils/errorHandler';
import styles from '../components/RegisterForm.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setEmailError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const res = await authService.forgotPassword(trimmed);
      setSuccessMessage(
        res?.message ||
          'If an account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setSubmitError(getErrorMessage(err) || 'Could not process request. Please try again.');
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
        <h1 className={styles.title}>Forgot your password?</h1>
        <p className={styles.subtitle}>
          Enter your email address and we will send a single-use reset link valid for 1 hour.
        </p>
      </header>

      {successMessage && (
        <div className={styles.alertSuccess} role="status">
          <svg className={styles.alertIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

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
            label="Work Email"
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="agent@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
              if (submitError) setSubmitError(null);
            }}
            error={emailError}
            disabled={isSubmitting}
            required
          />
        </div>

        <Button
          id="forgot-submit-btn"
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          isLoading={isSubmitting}
          disabled={isSubmitting}
          className={styles.submitButton}
        >
          Send Reset Link
        </Button>
      </form>

      <p className={styles.switchPrompt}>
        Remember your password?
        <Link to={ROUTES.LOGIN} className={styles.switchLink}>
          <span>Back to Sign In</span>
          <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
        </Link>
      </p>
    </div>
  );
}
