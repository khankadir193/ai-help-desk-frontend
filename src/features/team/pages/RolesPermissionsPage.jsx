import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import useRolesMatrix from '../hooks/useRolesMatrix';
import { useAuth } from '../../auth/hooks/useAuth';
import { canOpenPath } from '../../../config/sections';
import { isForbiddenError } from '../../../utils/errorHandler';
import AccessDenied from '../../../components/AccessDenied/AccessDenied';
import Modal from '../../../components/ui/Modal/Modal';
import ReadOnlyBanner from '../components/ReadOnlyBanner/ReadOnlyBanner';
import RolesMatrix from '../components/RolesMatrix/RolesMatrix';
import ProtectWorkspaceCard from '../components/ProtectWorkspaceCard/ProtectWorkspaceCard';
import RequestAccessDialog from '../components/RequestAccessDialog/RequestAccessDialog';
import './RolesPermissionsPage.css';

export default function RolesPermissionsPage() {
  const { setHeaderProps } = useOutletContext();
  const navigate = useNavigate();
  const { role: userRole, user } = useAuth();
  const canViewMembers = canOpenPath('/team', user || userRole);

  const {
    roles,
    permissions,
    canEdit,
    currentUserRole,
    adminContact,
    isLoading,
    isError,
    error,
    refetch,
    isDirty,
    modifiedPermissions,
    handleCellChange,
    handleReset,
    savePermissions,
    isSaving,
    requestRoleChange,
    isRequesting,
  } = useRolesMatrix();

  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);
  const [saveErrorMessage, setSaveErrorMessage] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Set shared header
  useEffect(() => {
    setHeaderProps({
      title: 'Roles & permissions',
      subtext: 'Understand what each role can access across your workspace.',
      actions: canViewMembers ? (
        <button
          type="button"
          className="roles-btn-back"
          onClick={() => navigate('/team')}
        >
          Back to members
        </button>
      ) : null,
    });
  }, [setHeaderProps, navigate, canViewMembers]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleRequestSubmit = useCallback(
    async (reason, requestedRole) => {
      const res = await requestRoleChange(reason, requestedRole);
      setToastMessage(res?.message || 'Access change request sent to Admins.');
      return res;
    },
    [requestRoleChange]
  );

  // Open the confirmation dialog listing exactly what will change
  const handleOpenConfirm = () => {
    if (!isDirty || !canEdit) return;
    setSaveErrorMessage(null);
    setIsConfirmSaveOpen(true);
  };

  const handleConfirmSave = async () => {
    try {
      setSaveErrorMessage(null);
      await savePermissions();
      setIsConfirmSaveOpen(false);
      setToastMessage('Permissions saved. Changes now apply to every user with each role.');
    } catch (err) {
      // 403 (admin rights lost mid-session): generic permission message —
      // retrying cannot help. Other failures show the server message.
      setSaveErrorMessage(
        isForbiddenError(err)
          ? "You don't have permission to do that."
          : err?.response?.data?.message || err?.message || 'Failed to update permissions.'
      );
    }
  };

  const handleDiscard = useCallback(() => {
    handleReset();
    setToastMessage('Changes discarded.');
  }, [handleReset]);

  if (isError) {
    // No permission (403): shared "No access" screen — no Retry. Header and
    // tabs stay visible.
    if (isForbiddenError(error)) {
      return <AccessDenied featureName="roles & permissions" role={userRole} />;
    }

    // Real failure (network / 5xx): normal error state with Retry.
    return (
      <div className="team-error-state" role="alert">
        <p className="team-error-message">
          Failed to load roles and permissions: {error?.userMessage || error?.message || 'Server error'}
        </p>
        <button
          type="button"
          className="team-retry-btn"
          onClick={() => refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="roles-page-content">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="team-toast" role="status" aria-live="polite">
          <span className="team-toast__icon" aria-hidden="true">✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Banner */}
      <ReadOnlyBanner
        canEdit={canEdit}
        currentUserRole={currentUserRole}
        adminContact={adminContact}
        onRequestAccess={() => setIsRequestDialogOpen(true)}
      />

      {/* Matrix Table Card — the ADMIN column stays read-only (locked
          server-side; admins can configure AGENT and CUSTOMER only) */}
      <RolesMatrix
        roles={roles}
        permissions={permissions}
        canEdit={canEdit}
        onCellChange={handleCellChange}
        isLoading={isLoading}
      />

      {/* Protect Workspace Footer Card */}
      <ProtectWorkspaceCard
        canEdit={canEdit}
        isDirty={isDirty}
        isSaving={isSaving}
        onRequestAccess={() => setIsRequestDialogOpen(true)}
        onSave={handleOpenConfirm}
        onReset={handleDiscard}
      />

      {/* Request Access Change Dialog */}
      <RequestAccessDialog
        isOpen={isRequestDialogOpen}
        onClose={() => setIsRequestDialogOpen(false)}
        onSubmit={handleRequestSubmit}
        isSubmitting={isRequesting}
      />

      {/* Admin Confirm Save Dialog — reviews the global changes before they
          apply to every user with each role */}
      <Modal
        isOpen={isConfirmSaveOpen}
        onClose={() => !isSaving && setIsConfirmSaveOpen(false)}
        title="Confirm permission changes"
        description="The following permission modifications will take effect across the workspace."
        size="md"
      >
        <div className="roles-confirm-content">
          <ul className="roles-confirm-list">
            {modifiedPermissions.map((item) => (
              <li key={item.id} className="roles-confirm-item">
                <span className="roles-confirm-item-name">{item.name}</span>
                <div className="roles-confirm-item-changes">
                  {Object.entries(item.values).map(([roleId, newVal]) => {
                    const oldVal = item.oldValues[roleId];
                    if (oldVal === newVal) return null;
                    return (
                      <span key={roleId} className="roles-confirm-diff">
                        <strong>{roleId}:</strong> {oldVal} &rarr; <em>{newVal}</em>
                      </span>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>

          {saveErrorMessage && (
            <div className="roles-confirm-error" role="alert">
              {saveErrorMessage}
            </div>
          )}

          <div className="roles-confirm-actions">
            <button
              type="button"
              className="roles-confirm-btn-cancel"
              onClick={() => setIsConfirmSaveOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="roles-confirm-btn-confirm"
              onClick={handleConfirmSave}
              disabled={isSaving}
            >
              {isSaving ? 'Applying changes…' : 'Apply changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
