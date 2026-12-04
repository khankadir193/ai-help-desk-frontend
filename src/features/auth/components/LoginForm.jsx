import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { validateLoginForm } from '../authValidation';
import { ROUTES } from '../../../constants/routes';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import styles from './LoginForm.module.css';

export default function LoginForm({ onSuccess }) {
  const { signIn, verify2faLogin } = useAuth();
  const location = useLocation();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState(null);
  const [requires2fa, setRequires2fa] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');

  const [successMessage, setSuccessMessage] = useState(
    location.state?.message || null
  );

  const [formData, setFormData] = useState({
    email: location.state?.email || '',
    password: '',
  });

  const [validationErrors, setValidationErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const handleDemoSelect = (e) => {
      const { email, password } = e.detail || {};
      if (email && password) {
        setFormData({ email, password });
        setValidationErrors({});
        setLoginError(null);
        setSuccessMessage(null);

        const submitBtn = document.getElementById('login-submit-btn');
        if (submitBtn) {
          submitBtn.focus();
        }
      }
    };

    window.addEventListener('helpdesk:demo-select', handleDemoSelect);
    return () => {
      window.removeEventListener('helpdesk:demo-select', handleDemoSelect);
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: undefined }));
    }

    if (loginError) {
      setLoginError(null);
    }

    if (successMessage) {
      setSuccessMessage(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (requires2fa) {
      const cleanCode = twoFaCode.trim();
      if (!cleanCode) {
        setLoginError('Please enter your 6-digit authenticator code or a recovery code.');
        return;
      }
      setIsLoggingIn(true);
      setLoginError(null);
      const res = await verify2faLogin(cleanCode);
      setIsLoggingIn(false);
      if (res.ok) {
        if (onSuccess) onSuccess(res.user);
      } else {
        setLoginError(res.error);
      }
      return;
    }

    const errors = validateLoginForm(formData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setIsLoggingIn(true);
    setLoginError(null);

    const result = await signIn(formData.email, formData.password);
    setIsLoggingIn(false);

    if (result.ok) {
      if (result.requires2fa) {
        setRequires2fa(true);
        setTwoFaCode('');
        return;
      }
      if (onSuccess) {
        onSuccess(result.user);
      }
    } else {
      setLoginError(result.error);
    }
  };

  return (
    <div className={styles.formWrapper}>
      <header className={styles.header}>
        <div className={styles.welcomeBadge}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <span>Welcome Back</span>
        </div>
        <h1 className={styles.title}>Sign in to your desk</h1>
        <p className={styles.subtitle}>Enter your credentials to access tickets and resolution queues</p>
      </header>

      {successMessage && (
        <div className={styles.alertSuccess} role="status" aria-live="polite">
          <svg className={styles.alertIcon} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span>{successMessage}</span>
        </div>
      )}

      {loginError && (
        <div className={styles.alertError} role="alert">
          <svg className={styles.alertIcon} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{loginError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {requires2fa ? (
          <div className={styles.fieldsStack}>
            <Input
              label="Two-Factor Verification Code"
              id="login-2fa-code"
              name="twoFaCode"
              type="text"
              autoComplete="one-time-code"
              placeholder="123456 or recovery code (XXXX-XXXX)"
              helperText={`Signing in as ${formData.email}. Enter a 6-digit authenticator code or a single-use recovery code.`}
              value={twoFaCode}
              onChange={(e) => {
                setTwoFaCode(e.target.value);
                if (loginError) setLoginError(null);
              }}
              disabled={isLoggingIn}
              required
            />
          </div>
        ) : (
          <>
            <div className={`${styles.fieldsStack} ${styles.fieldsStackWithForgot}`}>
              <Input
                label="Work Email"
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="agent@company.com"
                value={formData.email}
                onChange={handleChange}
                error={validationErrors.email}
                disabled={isLoggingIn}
                required
                leftIcon={
                  <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                }
              />

              <Input
                label="Password"
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter account password"
                value={formData.password}
                onChange={handleChange}
                error={validationErrors.password}
                disabled={isLoggingIn}
                required
                leftIcon={
                  <svg className={styles.inputIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                }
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
            </div>

            <div className={styles.authForgotRow}>
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                state={formData.email.trim() ? { email: formData.email.trim() } : undefined}
                className={styles.authForgotLink}
              >
                Forgot password?
              </Link>
            </div>
          </>
        )}

        <Button
          id="login-submit-btn"
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          isLoading={isLoggingIn}
          disabled={isLoggingIn}
          className={styles.submitButton}
        >
          {requires2fa ? 'Verify & Sign in' : 'Sign in to HelpDesk'}
        </Button>

        {requires2fa && (
          <Button
            type="button"
            variant="secondary"
            size="md"
            fullWidth
            disabled={isLoggingIn}
            onClick={() => {
              setRequires2fa(false);
              setTwoFaCode('');
              setLoginError(null);
            }}
            style={{ marginTop: 8 }}
          >
            Back to email &amp; password
          </Button>
        )}
      </form>

      <p className={styles.switchPrompt}>
        Don&apos;t have an account yet?
        <Link to={ROUTES.REGISTER} className={styles.switchLink}>
          <span>Create an account</span>
          <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
        </Link>
      </p>

      <div className={styles.securityNote}>
        <svg className={styles.securityIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span>Protected with HttpOnly session cookies & role security</span>
      </div>
    </div>
  );
}
