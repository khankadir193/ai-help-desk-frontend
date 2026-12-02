import { useEffect, useState } from 'react';
import SettingsCard from './SettingsCard';
import Modal from '../../../components/ui/Modal/Modal';
import './ActiveSessionCard.css';

export default function ActiveSessionCard({
  sessionData,
  onRevokeOthers,
}) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokeSuccess, setRevokeSuccess] = useState(null);

  // Auto-dismiss the success note; cleared on unmount to avoid leaks
  useEffect(() => {
    if (!revokeSuccess) return undefined;
    const timer = setTimeout(() => setRevokeSuccess(null), 3000);
    return () => clearTimeout(timer);
  }, [revokeSuccess]);

  const current = sessionData?.current_session || {
    browser: 'Current browser',
    ip_address: null,
    location: 'Location unavailable',
  };
  const otherSessions = Array.isArray(sessionData?.other_sessions)
    ? sessionData.other_sessions
    : [];
  const locationParts = [
    current.ip_address ? `IP ${current.ip_address}` : null,
    current.location || 'Location unavailable',
    'Current session',
  ].filter(Boolean);

  const handleRevoke = async () => {
    setIsRevoking(true);
    try {
      await onRevokeOthers();
      setShowConfirmModal(false);
      setRevokeSuccess('Other sessions revoked.');
    } catch {
      // Handled in hook
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <>
      <SettingsCard title="Active session">
        <div className="active-session__info">
          <span className="active-session__browser">{current.browser || 'Unknown browser/device'}</span>
          <span className="active-session__location">
            {locationParts.join(' · ')}
          </span>
          <span className="active-session__status">✓ Active now</span>
        </div>

        {otherSessions.length > 0 && (
          <div className="active-session__others" aria-label="Other active sessions">
            <span className="active-session__others-title">
              Other sessions ({otherSessions.length})
            </span>
            <ul className="active-session__others-list">
              {otherSessions.map((sess) => (
                <li key={sess.id} className="active-session__other-item">
                  <span className="active-session__other-browser">
                    {sess.browser || 'Unknown browser/device'}
                  </span>
                  <span className="active-session__other-meta">
                    {[
                      sess.ip_address ? `IP ${sess.ip_address}` : null,
                      sess.location || 'Location unavailable',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {revokeSuccess && (
          <span className="active-session__success">{revokeSuccess}</span>
        )}

        <button
          type="button"
          className="settings-btn-outline active-session__btn"
          onClick={() => setShowConfirmModal(true)}
        >
          Sign out other sessions
        </button>
      </SettingsCard>

      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Sign out other sessions?"
        description="This will sign out your account from all other devices and browsers. Your current session will remain active."
        size="sm"
        footer={
          <div className="active-session__modal-actions">
            <button
              type="button"
              className="settings-btn-outline"
              onClick={() => setShowConfirmModal(false)}
              disabled={isRevoking}
            >
              Cancel
            </button>
            <button
              type="button"
              className="active-session__btn-confirm"
              onClick={handleRevoke}
              disabled={isRevoking}
            >
              {isRevoking ? 'Signing out...' : 'Sign out other sessions'}
            </button>
          </div>
        }
      >
        <p className="active-session__modal-desc">
          Are you sure you want to sign out other sessions? Anyone currently signed in on other devices will need to sign in again.
        </p>
      </Modal>
    </>
  );
}

