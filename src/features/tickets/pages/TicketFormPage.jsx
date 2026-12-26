import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/hooks/useAuth';
import { useCan } from '../../../hooks/useCan';
import { can } from '../../../lib/accessControl';
import { useTicket, useCreateTicket, useUpdateTicket, TICKET_QUERY_KEYS } from '../hooks/useTickets';
import ticketService from '../services/ticketService';
import { finalizeTicketCreation } from '../utils/postCreateTicket';
import { formatTicketId, formatShortDate } from '../utils/ticketFormatters';
import TicketForm from '../components/TicketForm';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import AccessDenied from '../../../components/AccessDenied/AccessDenied';
import styles from './TicketFormPage.module.css';

export default function TicketFormPage({ mode = 'create' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, user, isLoading: isAuthLoading } = useAuth();
  const canCreate = useCan('ticket_creation');
  const isEditMode = mode === 'edit';
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { data: ticket, isLoading, isError, error } = useTicket(isEditMode ? id : null);
  const createMutation = useCreateTicket();
  const updateMutation = useUpdateTicket();

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  if (isAuthLoading) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size="lg" label="Checking permissions..." />
      </div>
    );
  }

  if (!isEditMode && (!user || !canCreate)) {
    return (
      <AccessDenied
        featureName="ticket creation"
        role={role}
        returnPath="/tickets"
      />
    );
  }

  if (isEditMode && role === 'CUSTOMER') {
    return (
      <AccessDenied
        title="Access restricted"
        message="You do not have permission to edit this ticket."
        returnPath="/tickets"
      />
    );
  }

  if (isEditMode && isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size="lg" label="Loading ticket details..." />
      </div>
    );
  }

  if (isEditMode && isError) {
    if (error?.response?.status === 403) {
      return (
        <AccessDenied
          title="Access restricted"
          message="You do not have permission to edit this ticket."
          returnPath="/tickets"
        />
      );
    }
    return (
      <div className={styles.errorContainer}>
        <h3>Unable to load ticket</h3>
        <p>{error?.response?.data?.message || error?.message || 'Ticket not found.'}</p>
        <Link to="/tickets" className={styles.backLink}>← Return to tickets</Link>
      </div>
    );
  }

  const ticketCode = ticket ? formatTicketId(ticket.id) : '';
  const createdDate = ticket ? formatShortDate(ticket.created_at) : '';

  const handleSubmit = async (formData, meta = {}) => {
    setIsSaving(true);
    try {
      if (isEditMode) {
        const updatePayload = {
          ...(role !== 'AGENT' && {
            title: formData.title,
            description: formData.description,
          }),
          category_id: formData.category_id,
          priority: formData.priority,
        };
        let latestTicket = await updateMutation.mutateAsync({ id, data: updatePayload });
        let statusOrAssignmentChanged = false;

        if (can(user || role, 'update_status') && meta.status && meta.status !== ticket?.status) {
          latestTicket = await ticketService.updateTicketStatus(id, meta.status);
          statusOrAssignmentChanged = true;
        }
        if (
          can(user || role, 'assign_reassign_tickets') &&
          meta.assignedAgentId !== undefined &&
          meta.assignedAgentId !== (ticket?.assigned_agent_id ?? null)
        ) {
          latestTicket = await ticketService.updateTicketAssignment(id, meta.assignedAgentId);
          statusOrAssignmentChanged = true;
        }

        if (statusOrAssignmentChanged) {
          if (latestTicket?.id) {
            queryClient.setQueryData(TICKET_QUERY_KEYS.detail(id), latestTicket);
          }
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.detail(id) }),
            queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.lists() }),
            queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.historyList(id) }),
            queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.agents() }),
            queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
          ]);
        }

        setIsDirty(false);
        navigate(`/tickets/${id}`);
      } else {
        const created = await createMutation.mutateAsync(formData);
        const { destination, toast } = await finalizeTicketCreation({
          created,
          meta,
          user,
          queryClient,
        });
        setIsDirty(false);
        navigate(destination, { state: { toast } });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      const confirmDiscard = window.confirm('Discard unsaved changes? Your changes will be lost.');
      if (!confirmDiscard) return;
    }
    if (isEditMode) {
      navigate(`/tickets/${id}`);
    } else {
      navigate('/tickets');
    }
  };

  return (
    <div className={styles.pageContainer} aria-label={isEditMode ? 'Edit ticket' : 'Create ticket'}>
      {/* Top Header */}
      <div className={styles.header}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link to="/tickets" className={styles.breadcrumbLink}>Tickets</Link>
          <span className={styles.breadcrumbDivider}>/</span>
          <span className={styles.breadcrumbCurrent}>
            {isEditMode ? ticketCode : 'Create ticket'}
          </span>
        </nav>

        <h1 className={styles.title}>
          {isEditMode ? 'Edit ticket' : 'Create ticket'}
        </h1>

        <p className={styles.subtext}>
          {isEditMode
            ? `${ticketCode} · Created ${createdDate} · Changes stay local until you save. * Required fields.`
            : 'Log a customer request and route it to the right team. Fields marked * are required.'}
        </p>
      </div>

      {/* Main Form */}
      <TicketForm
        mode={mode}
        initialData={isEditMode ? ticket : null}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isSubmitting={isSaving || createMutation.isPending || updateMutation.isPending}
        onDirtyChange={setIsDirty}
      />
    </div>
  );
}
