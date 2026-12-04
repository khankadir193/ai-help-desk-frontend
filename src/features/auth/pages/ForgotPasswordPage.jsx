import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';
import authService from '../services/authService';
import { validateForgotPasswordEmail, formatAuthFlowError } from '../authValidation';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import styles from '../components/LoginForm.module.css';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [emailError, setEmailError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateForgotPasswordEmail(email);
    if (validationError) {
      setEmailError(validationError);
      return;
    }

    const trimmed = email.trim();
    setEmailError(null);
    setSubmitError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const res = await authService.forgotPassword(trimmed);
      setSuccessMessage(
        res?.message ||
          'If an account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setSubmitError(
        formatAuthFlowError(err, 'Could not process your request right now. Please try again.')
      );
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
        <h1 className={styles.title}>Forgot your password?</h1>
        <p className={styles.subtitle}>
          Enter your email address and we will send a single-use reset link valid for 1 hour.
        </p>
      </header>

      {successMessage && (
        <div className={styles.alertSuccess} role="status" aria-live="polite">
          <svg className={styles.alertIcon} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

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
            leftIcon={
              <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            }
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
