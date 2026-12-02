import { useState } from 'react';
import QRCode from 'qrcode';
import Modal from '../../../components/ui/Modal/Modal';
import './Manage2faDialog.css';

export default function Manage2faDialog({
  isOpen,
  onClose,
  isEnabled = false,
  recoveryCodesRemaining = 0,
  onSetup2fa,
  onVerify2fa,
  onDisable2fa,
}) {
  const [setupData, setSetupData] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const handleClose = () => {
    setSetupData(null);
    setQrDataUrl('');
    setVerifyCode('');
    setRecoveryCodes(null);
    setCopiedCodes(false);
    setDisablePassword('');
    setDisableCode('');
    setServerError(null);
    onClose();
  };

  const handleStartSetup = async () => {
    setIsSubmitting(true);
    setServerError(null);
    try {
      const data = await onSetup2fa();
      const dataUrl = data?.otpauth_url
        ? await QRCode.toDataURL(data.otpauth_url, { width: 176, margin: 1 })
        : '';
      setSetupData(data);
      setQrDataUrl(dataUrl);
      setVerifyCode('');
    } catch (err) {
      setServerError(err?.response?.data?.message || err?.message || 'Failed to start 2FA setup.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    const clean = verifyCode.trim();
    if (!clean) {
      setServerError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setIsSubmitting(true);
    setServerError(null);
    try {
      const res = await onVerify2fa({ code: clean });
      setRecoveryCodes(Array.isArray(res?.recovery_codes) ? res.recovery_codes : []);
      setSetupData(null);
      setQrDataUrl('');
      setVerifyCode('');
    } catch (err) {
      setServerError(err?.response?.data?.message || err?.message || 'Verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisable = async (e) => {
    e.preventDefault();
    if (!disablePassword || !disableCode.trim()) {
      setServerError('Enter both your current password and a verification or recovery code.');
      return;
    }
    setIsSubmitting(true);
    setServerError(null);
    try {
      await onDisable2fa({ password: disablePassword, code: disableCode.trim() });
      handleClose();
    } catch (err) {
      setServerError(err?.response?.data?.message || err?.message || 'Could not disable 2FA.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyRecoveryCodes = async () => {
    if (!recoveryCodes || recoveryCodes.length === 0) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setCopiedCodes(true);
    } catch {
      setCopiedCodes(false);
    }
  };

  let footerContent = (
    <div className="manage-2fa__actions">
      <button
        type="button"
        className="manage-2fa__btn-cancel"
        onClick={handleClose}
        disabled={isSubmitting}
      >
        Close
      </button>
    </div>
  );

  if (recoveryCodes) {
    footerContent = (
      <div className="manage-2fa__actions">
        <button
          type="button"
          className="manage-2fa__btn-cancel"
          onClick={handleCopyRecoveryCodes}
        >
          {copiedCodes ? 'Copied' : 'Copy codes'}
        </button>
        <button
          type="button"
          className="manage-2fa__btn-submit"
          onClick={handleClose}
        >
          Done
        </button>
      </div>
    );
  } else if (!isEnabled && !setupData) {
    footerContent = (
      <div className="manage-2fa__actions">
        <button
          type="button"
          className="manage-2fa__btn-cancel"
          onClick={handleClose}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="button"
          className="manage-2fa__btn-submit"
          onClick={handleStartSetup}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Preparing...' : 'Set up authenticator'}
        </button>
      </div>
    );
  } else if (setupData) {
    footerContent = (
      <div className="manage-2fa__actions">
        <button
          type="button"
          className="manage-2fa__btn-cancel"
          onClick={handleClose}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          form="verify-2fa-setup-form"
          className="manage-2fa__btn-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Verifying...' : 'Verify & Enable'}
        </button>
      </div>
    );
  } else if (isEnabled) {
    footerContent = (
      <div className="manage-2fa__actions">
        <button
          type="button"
          className="manage-2fa__btn-cancel"
          onClick={handleClose}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          form="disable-2fa-form"
          className="manage-2fa__btn-danger"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Disabling...' : 'Disable 2FA'}
        </button>
      </div>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Two-factor authentication"
      description="Protect your account with a time-based authenticator app and single-use recovery codes."
      size="md"
      footer={footerContent}
    >
      <div className="manage-2fa__content">
        {serverError && <div className="manage-2fa__error">{serverError}</div>}

        {recoveryCodes ? (
          <div className="manage-2fa__box">
            <span className="manage-2fa__badge">✓ Two-factor authentication enabled</span>
            <p className="manage-2fa__box-desc">
              Save these single-use recovery codes in a safe place. Each code works once if you lose access to your authenticator app, and they will not be shown again.
            </p>
            <div className="manage-2fa__codes-grid" aria-label="Recovery codes">
              {recoveryCodes.map((code) => (
                <code key={code} className="manage-2fa__code-pill">
                  {code}
                </code>
              ))}
            </div>
          </div>
        ) : setupData ? (
          <form id="verify-2fa-setup-form" onSubmit={handleVerifySetup} className="manage-2fa__setup-stack">
            <div className="manage-2fa__qr-row">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Authenticator QR code"
                  className="manage-2fa__qr-img"
                />
              )}
              <div className="manage-2fa__info">
                <span className="manage-2fa__label">1. Scan with your authenticator app</span>
                <span className="manage-2fa__subtext">
                  Scan this QR code with Google Authenticator, 1Password, or Authy, or enter the setup key manually:
                </span>
                <code className="manage-2fa__secret">{setupData.secret}</code>
              </div>
            </div>

            <div className="manage-2fa__field">
              <label htmlFor="verify-totp-code" className="manage-2fa__label">
                2. Enter the 6-digit verification code
              </label>
              <input
                id="verify-totp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                className="manage-2fa__input"
                value={verifyCode}
                onChange={(e) => {
                  setVerifyCode(e.target.value);
                  if (serverError) setServerError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>
          </form>
        ) : isEnabled ? (
          <form id="disable-2fa-form" onSubmit={handleDisable} className="manage-2fa__setup-stack">
            <div className="manage-2fa__box">
              <span className="manage-2fa__badge">✓ Authenticator active</span>
              <p className="manage-2fa__box-desc">
                Verification codes are required when signing in. {recoveryCodesRemaining} single-use recovery {recoveryCodesRemaining === 1 ? 'code' : 'codes'} remaining.
              </p>
            </div>

            <div className="manage-2fa__warning">
              Disabling 2FA requires both your current password and a current 6-digit code (or recovery code).
            </div>

            <div className="manage-2fa__field">
              <label htmlFor="disable-2fa-password" className="manage-2fa__label">
                Current password
              </label>
              <input
                id="disable-2fa-password"
                type="password"
                autoComplete="current-password"
                className="manage-2fa__input"
                value={disablePassword}
                onChange={(e) => {
                  setDisablePassword(e.target.value);
                  if (serverError) setServerError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="manage-2fa__field">
              <label htmlFor="disable-2fa-code" className="manage-2fa__label">
                6-digit authenticator code or recovery code
              </label>
              <input
                id="disable-2fa-code"
                type="text"
                autoComplete="one-time-code"
                placeholder="123456 or XXXX-XXXX"
                className="manage-2fa__input"
                value={disableCode}
                onChange={(e) => {
                  setDisableCode(e.target.value);
                  if (serverError) setServerError(null);
                }}
                disabled={isSubmitting}
                required
              />
            </div>
          </form>
        ) : (
          <div className="manage-2fa__box">
            <span className="manage-2fa__label">Authenticator app not enabled</span>
            <p className="manage-2fa__box-desc">
              Use any TOTP authenticator app (Google Authenticator, 1Password, Authy) to generate 6-digit sign-in codes and receive single-use backup recovery codes.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
