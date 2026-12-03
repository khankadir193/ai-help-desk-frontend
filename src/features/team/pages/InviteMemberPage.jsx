import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import teamService from '../services/teamService';
import useInviteForm from '../hooks/useInviteForm';
import useInviteSubmit from '../hooks/useInviteSubmit';
import { useTeams } from '../hooks/useTeams';
import { useAuth } from '../../auth/hooks/useAuth';
import { canAccess } from '../../../lib/accessControl';
import { canOpenPath, getDefaultPage } from '../../../config/sections';
import { canInvite } from '../utils/teamPermissions';
import AccessDenied from '../../../components/AccessDenied/AccessDenied';
import { setTeamNavGuard } from '../utils/teamNavGuard';
import InviteForm from '../components/InviteForm/InviteForm';
import InvitationReviewCard from '../components/InvitationReviewCard/InvitationReviewCard';
import WhatHappensNextCard from '../components/WhatHappensNextCard/WhatHappensNextCard';
import InviteConfirmDialog from '../components/InviteConfirmDialog/InviteConfirmDialog';
import Modal from '../../../components/ui/Modal/Modal';
import { getErrorMessage } from '../../../utils/errorHandler';
import './InviteMemberPage.css';

export default function InviteMemberPage() {
  const { setHeaderProps } = useOutletContext();
  const navigate = useNavigate();
  const { role: userRole, user } = useAuth();
  const isAuthorized = canInvite(user || userRole);

  // Fetch invite options from API
  const { data: inviteOptionsData } = useQuery({
    queryKey: ['team', 'invite-options'],
    queryFn: teamService.getInviteOptions,
    enabled: isAuthorized,
    staleTime: 1000 * 60 * 10,
  });

  const { teams: teamsList } = useTeams({ enabled: isAuthorized });

  const rolesConfig = inviteOptionsData?.roles || [
    {
      id: 'AGENT',
      name: 'Support Agent',
      title: 'Support Agent',
      description: 'Work on assigned tickets and draft knowledge articles.',
      admin_only: false,
    },
    {
      id: 'ADMIN',
      name: 'Admin',
      title: 'Admin',
      description: 'Full access, including billing and workspace security.',
      admin_only: true,
    },
  ];

  const assignableRoles = inviteOptionsData?.assignable_roles || (userRole === 'ADMIN' ? ['AGENT', 'ADMIN'] : ['AGENT']);
  const expiryDays = inviteOptionsData?.expiry_days || 7;

  // Form Hook
  const {
    values,
    errors,
    touched,
    isDirty,
    setEmail,
    setRole,
    setTeam,
    handleEmailBlur,
    validate,
    setFieldError,
    reset,
  } = useInviteForm({
    initialRole: 'AGENT',
    initialTeam: teamsList[0] || 'General support',
  });

  // Submission Hook
  const { submitInvitation, resendInvitation, isSubmitting } = useInviteSubmit();

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDiscardDialogOpen, setIsDiscardDialogOpen] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [pendingConflict, setPendingConflict] = useState(null);
  const [statusLabel, setStatusLabel] = useState('Draft · Not sent');

  // Beforeunload listener for unsaved changes guard
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Intercept in-app tab navigation (TeamTabs) while the form has unsaved
  // changes, so leaving via Members/Performance/Roles shows the discard dialog.
  useEffect(() => {
    return setTeamNavGuard(() => {
      if (isDirty) {
        setIsDiscardDialogOpen(true);
        return false;
      }
      return true;
    });
  }, [isDirty]);

  const backTarget = canOpenPath('/team', user || userRole)
    ? '/team'
    : (getDefaultPage('team', user || userRole) || '/');

  // Set shared header
  const handleBackToMembers = useCallback(() => {
    if (isDirty) {
      setIsDiscardDialogOpen(true);
    } else {
      navigate(backTarget);
    }
  }, [isDirty, navigate, backTarget]);

  useEffect(() => {
    setHeaderProps({
      title: 'Invite a team member',
      subtext: 'Give a teammate the right access to your support workspace.',
      actions: (
        <button
          type="button"
          className="invite-btn-back"
          onClick={handleBackToMembers}
        >
          {canOpenPath('/team', user || userRole) ? 'Back to members' : 'Back to team'}
        </button>
      ),
    });
  }, [setHeaderProps, handleBackToMembers, user, userRole]);

  // Open review confirmation dialog
  const handleReviewClick = () => {
    setServerError(null);
    setPendingConflict(null);
    const isValid = validate();
    if (isValid) {
      setIsConfirmOpen(true);
    }
  };

  // Perform invitation submission (using existing resend endpoint when pending role/team match)
  const submitInvitationRequest = async (resendIfPending = false) => {
    try {
      setServerError(null);
      if (!resendIfPending) {
        setPendingConflict(null);
      }

      const useExistingResendEndpoint =
        resendIfPending &&
        pendingConflict?.id &&
        pendingConflict.role === values.role &&
        pendingConflict.team === values.team;

      const invitation = useExistingResendEndpoint
        ? await resendInvitation(pendingConflict.id)
        : await submitInvitation({
            email: values.email.trim().toLowerCase(),
            role: values.role,
            team: values.team,
            ...(resendIfPending ? { resendIfPending: true } : {}),
          });

      // Report the REAL delivery outcome — never claim "Sent" for an
      // unsent email. The Members tab shows a matching toast.
      const deliveryFailed = invitation?.email_delivery?.sent === false;
      setStatusLabel(deliveryFailed ? 'Created · email not sent' : 'Sent');
      setPendingConflict(null);
      setIsConfirmOpen(false);

      // Redirect to /team (Members tab) where pending invite appears
      navigate('/team', {
        state: {
          invitedEmail: values.email.trim().toLowerCase(),
          isResend: Boolean(resendIfPending),
          deliveryFailed,
        },
      });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        getErrorMessage(err) ||
        'Failed to send invitation. Please try again.';

      setServerError(msg);

      const details = err?.response?.data?.details;
      if (err?.response?.status === 409) {
        setFieldError('email', msg);
        if (details?.code === 'INVITATION_PENDING' && details?.invitation) {
          setPendingConflict(details.invitation);
        } else {
          setPendingConflict(null);
        }
      } else {
        setPendingConflict(null);
      }
    }
  };

  const handleConfirmSend = () => submitInvitationRequest(false);
  const handleConfirmResend = () => submitInvitationRequest(true);

  // Handle Discard Confirmation
  const handleConfirmDiscard = () => {
    setIsDiscardDialogOpen(false);
    reset();
    navigate('/team');
  };

  // If Support Agent or Customer attempts to access Invite directly:
  // shared "No access" screen (no API calls were made — both data queries
  // above are gated on isAuthorized). Admins keep the full form.
  if (!isAuthorized) {
    const canViewTeam = canAccess(user || userRole, 'team');
    return (
      <AccessDenied
        featureName="member invitations"
        role={userRole}
        // Team members stay viewable for AGENT; CUSTOMER gets the default
        // primary action (allowed home route) instead.
        primaryAction={
          canViewTeam ? { label: canOpenPath('/team', user || userRole) ? 'Back to Members' : 'Back to Team', to: backTarget } : undefined
        }
      />
    );
  }

  return (
    <div className="invite-page-grid">
      {/* Left Column: Form (2fr) */}
      <div className="invite-grid-left">
        <InviteForm
          email={values.email}
          role={values.role}
          team={values.team}
          rolesConfig={rolesConfig}
          teamsList={teamsList}
          assignableRoles={assignableRoles}
          errors={errors}
          touched={touched}
          isDirty={isDirty}
          statusLabel={statusLabel}
          onEmailChange={setEmail}
          onEmailBlur={handleEmailBlur}
          onRoleChange={setRole}
          onTeamChange={setTeam}
          onCancel={handleBackToMembers}
          onSubmit={handleReviewClick}
        />
      </div>

      {/* Right Column: Review & Next Steps (1fr) */}
      <div className="invite-grid-right">
        <InvitationReviewCard
          email={values.email}
          role={values.role}
          team={values.team}
        />

        <WhatHappensNextCard expiryDays={expiryDays} />
      </div>

      {/* Confirm and Send Modal Dialog */}
      <InviteConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => {
          setIsConfirmOpen(false);
          setServerError(null);
          setPendingConflict(null);
        }}
        onConfirm={handleConfirmSend}
        onResendPending={handleConfirmResend}
        pendingConflict={pendingConflict}
        email={values.email}
        role={values.role}
        team={values.team}
        isSubmitting={isSubmitting}
        serverError={serverError}
      />

      {/* Unsaved Changes Guard Dialog */}
      <Modal
        isOpen={isDiscardDialogOpen}
        onClose={() => setIsDiscardDialogOpen(false)}
        title="Discard unsaved invitation?"
        description="You have unsaved details in your member invitation. If you leave now, your changes will be discarded."
        size="sm"
      >
        <div className="invite-discard-actions">
          <button
            type="button"
            className="invite-discard-btn-stay"
            onClick={() => setIsDiscardDialogOpen(false)}
          >
            Stay
          </button>
          <button
            type="button"
            className="invite-discard-btn-discard"
            onClick={handleConfirmDiscard}
          >
            Discard
          </button>
        </div>
      </Modal>
    </div>
  );
}
