import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';
import { can, canCreateTickets } from '../../../lib/accessControl';
import { useTicket, useCreateTicket, useUpdateTicket } from '../hooks/useTickets';
import ticketService from '../services/ticketService';
import { formatTicketId, formatShortDate } from '../utils/ticketFormatters';
import TicketForm from '../components/TicketForm';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import AccessDenied from '../../../components/AccessDenied/AccessDenied';
import styles from './TicketFormPage.module.css';

export default function TicketFormPage({ mode = 'create' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const isEditMode = mode === 'edit';

  const { data: ticket, isLoading, isError, error } = useTicket(isEditMode ? id : null);
  const createMutation = useCreateTicket();
  const updateMutation = useUpdateTicket();

  if (!isEditMode && !canCreateTickets(user)) {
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
    if (isEditMode) {
      const updatePayload = {
        title: formData.title,
        description: formData.description,
        category_id: formData.category_id,
        priority: formData.priority,
      };
      await updateMutation.mutateAsync({ id, data: updatePayload });

      if (can(user || role, 'update_status') && meta.status && meta.status !== ticket?.status) {
        await ticketService.updateTicketStatus(id, meta.status);
      }
      if (can(user || role, 'assign_reassign_tickets') && meta.assignedAgentId !== undefined && meta.assignedAgentId !== (ticket?.assigned_agent_id ?? null)) {
        await ticketService.updateTicketAssignment(id, meta.assignedAgentId);
      }
      navigate(`/tickets/${id}`);
    } else {
      const created = await createMutation.mutateAsync(formData);
      const newId = created?.id || created?.data?.id || created?.data?.ticket?.id;
      if (newId && can(user || role, 'assign_reassign_tickets') && meta.assignedAgentId) {
        try {
          await ticketService.updateTicketAssignment(newId, meta.assignedAgentId);
        } catch (err) {
          console.error('Failed to assign agent on creation:', err);
        }
      }
      if (newId) {
        navigate(`/tickets/${newId}`);
      } else {
        navigate('/tickets');
      }
    }
  };

  const handleCancel = () => {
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
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}
