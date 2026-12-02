import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AUTH_QUERY_KEY } from '../authContextInstance';
import { ROUTES } from '../../../constants/routes';
import teamService from '../../team/services/teamService';
import Button from '../../../components/ui/Button/Button';
import Input from '../../../components/ui/Input/Input';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import { getErrorMessage } from '../../../utils/errorHandler';
import styles from '../components/RegisterForm.module.css';

const STATE_MESSAGES = {
  invalid: {
    title: 'Invalid invitation link',
    body: 'This invitation link is invalid or incomplete. Please check the link from your email or request a new invite.',
  },
  expired: {
    title: 'Invitation expired',
    body: 'This invitation has expired (links are valid for 7 days). Ask a workspace administrator to resend your invitation.',
  },
  revoked: {
    title: 'Invitation revoked',
    body: 'This invitation was revoked by a workspace administrator and can no longer be used.',
  },
  used: {
    title: 'Invitation already used',
    body: 'This invitation has already been accepted or an account already exists for this email address.',
  },
};

export default function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const token = (searchParams.get('token') || '').trim();

  const {
    data: validationData,
    isLoading: isValidating,
    isError: isValidationError,
    error: validationError,
  } = useQuery({
    queryKey: ['team', 'invitation-validate', token],
    queryFn: ({ signal }) => teamService.validateInvitation(token, { signal }),
    enabled: Boolean(token),
    retry: false,
    staleTime: 0,
  });

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);

  const validateForm = () => {
    const errors = {};
    const cleanName = name.trim();
    if (!cleanName) {
      errors.name = 'Full name is required.';
    } else if (cleanName.length > 100) {
      errors.name = 'Full name must be under 100 characters.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (password.length > 72) {
      errors.password = 'Password must be at most 72 characters.';
    }
    return errors;
  };

  if (!token) {
    const info = STATE_MESSAGES.invalid;
    return (
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <div className={styles.startBadge}>
            <span>Team Invitation</span>
          </div>
          <h1 className={styles.title}>{info.title}</h1>
          <p className={styles.subtitle}>{info.body}</p>
        </header>

        <div className={styles.alertError} role="alert">
          <span>{info.body}</span>
        </div>

        <Link to={ROUTES.LOGIN} style={{ textDecoration: 'none', display: 'block' }}>
          <Button type="button" variant="primary" size="md" fullWidth className={styles.submitButton}>
            Go to Sign In
          </Button>
        </Link>
      </div>
    );
  }

  if (isValidating) {
    return (
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <div className={styles.startBadge}>
            <span>Team Invitation</span>
          </div>
          <h1 className={styles.title}>Verifying invitation</h1>
          <p className={styles.subtitle}>Checking your invitation link...</p>
        </header>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
          <Spinner size="md" label="Validating invitation..." />
        </div>
      </div>
    );
  }

  if (isValidationError || !validationData?.valid || !validationData?.invitation) {
    const rawState = validationData?.state;
    const stateKey = STATE_MESSAGES[rawState] ? rawState : 'invalid';
    const info = STATE_MESSAGES[stateKey];
    const message = isValidationError
      ? getErrorMessage(validationError) || info.body
      : validationData?.message || info.body;

    return (
      <div className={styles.formWrapper}>
        <header className={styles.header}>
          <div className={styles.startBadge}>
            <span>Team Invitation</span>
          </div>
          <h1 className={styles.title}>{info.title}</h1>
          <p className={styles.subtitle}>{message}</p>
        </header>

        <div className={styles.alertError} role="alert">
          <span>{message}</span>
        </div>

        <Link to={ROUTES.LOGIN} style={{ textDecoration: 'none', display: 'block' }}>
          <Button type="button" variant="primary" size="md" fullWidth className={styles.submitButton}>
            Go to Sign In
          </Button>
        </Link>
      </div>
    );
  }

  const invitation = validationData.invitation;
  const roleLabel = invitation?.role === 'ADMIN' ? 'Admin' : 'Support Agent';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const user = await teamService.acceptInvitation({
        token,
        name: name.trim(),
        password,
      });
      setIsAccepted(true);
      if (user?.id) {
        queryClient.setQueryData(AUTH_QUERY_KEY, user);
        setTimeout(() => navigate(ROUTES.HOME, { replace: true }), 700);
      } else {
        setTimeout(
          () =>
            navigate(ROUTES.LOGIN, {
              replace: true,
              state: {
                email: invitation?.email || '',
                message: 'Invitation accepted! Please sign in.',
              },
            }),
          700,
        );
      }
    } catch (err) {
      setSubmitError(getErrorMessage(err) || 'Could not accept invitation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.formWrapper}>
      <header className={styles.header}>
        <div className={styles.startBadge}>
          <span>{roleLabel} · {invitation?.team || 'Support'}</span>
        </div>
        <h1 className={styles.title}>Accept your invitation</h1>
        <p className={styles.subtitle}>
          Complete your account setup to join as <strong>{roleLabel}</strong>
        </p>
      </header>

      {isAccepted && (
        <div className={styles.alertSuccess} role="status" aria-live="polite">
          <span>Account activated! Signing you in...</span>
        </div>
      )}

      {submitError && (
        <div className={styles.alertError} role="alert">
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldsStack}>
          <Input
            label="Work Email"
            id="invite-email"
            name="email"
            type="email"
            value={invitation?.email || ''}
            disabled
            readOnly
          />

          <Input
            label="Full Name"
            id="invite-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              if (submitError) setSubmitError(null);
            }}
            error={fieldErrors.name}
            disabled={isSubmitting || isAccepted}
            required
          />

          <Input
            label="Password"
            id="invite-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create password (min. 8 characters)"
            helperText="Must be between 8 and 72 characters."
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              if (submitError) setSubmitError(null);
            }}
            error={fieldErrors.password}
            disabled={isSubmitting || isAccepted}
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
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          isLoading={isSubmitting}
          disabled={isSubmitting || isAccepted}
          className={styles.submitButton}
        >
          Accept Invitation & Join
        </Button>
      </form>

      <p className={styles.switchPrompt}>
        Already have an account?
        <Link to={ROUTES.LOGIN} className={styles.switchLink}>
          <span>Sign in</span>
          <span className={styles.switchArrow} aria-hidden="true">&rarr;</span>
        </Link>
      </p>
    </div>
  );
}
