import { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../../components/Icon/Icon';
import { useTicket, useAiStatus } from '../hooks/useTickets';
import { useTicketPermissions } from '../hooks/useTicketPermissions';
import { useAuth } from '../../auth/hooks/useAuth';
import { can } from '../../../lib/accessControl';
import { formatTicketId } from '../utils/ticketFormatters';
import { isAiEnabledForTicket } from '../utils/aiAvailability';
import TicketContextCard from '../components/TicketContextCard';
import AiAssistancePanel from '../components/AiAssistancePanel';
import AiReplyDraft from '../components/AiReplyDraft';
import AiKbRecommendations from '../components/AiKbRecommendations';
import ConversationThread from '../components/ConversationThread';
import CustomerCard from '../components/CustomerCard';
import TicketInfoCard from '../components/TicketInfoCard';
import TicketCsatCard from '../components/TicketCsatCard';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import AccessDenied from '../../../components/AccessDenied/AccessDenied';
import styles from './TicketDetailPage.module.css';

function formatHeaderDateTime(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const dateFormatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timeFormatted = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `Created ${dateFormatted} at ${timeFormatted}`;
  } catch {
    return dateStr;
  }
}

export default function TicketDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const isStaff = role === 'AGENT' || role === 'ADMIN';
  const canViewKb = can(user || role, 'knowledge_base');

  const { data: ticket, isLoading, isError, error } = useTicket(id);
  const ticketPermissions = useTicketPermissions(ticket);
  const { data: aiStatus } = useAiStatus({ enabled: Boolean(ticket && ticketPermissions.canViewAi) });
  const isAiEnabled = isAiEnabledForTicket(aiStatus);
  const isReplyDraftEnabled = isAiEnabled && aiStatus?.draft_mode !== 'OFF';
  const [draftToUse, setDraftToUse] = useState('');
  const [dismissedToastMsg, setDismissedToastMsg] = useState('');
  const incomingToast = location.state?.toast;
  const activeToast =
    incomingToast?.message && incomingToast.message !== dismissedToastMsg
      ? incomingToast
      : null;

  useEffect(() => {
    if (!incomingToast?.message) return;
    const timer = setTimeout(() => {
      navigate(location.pathname + location.search, { replace: true, state: null });
    }, 5000);
    return () => clearTimeout(timer);
  }, [incomingToast, location.pathname, location.search, navigate]);

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size="lg" label="Loading ticket details..." />
      </div>
    );
  }

  if (isError) {
    const status = error?.response?.status;
    if (status === 403) {
      return (
        <AccessDenied
          title="Access restricted"
          message="You do not have permission to view this ticket."
          returnPath="/tickets"
        />
      );
    }
    return (
      <div className={styles.errorContainer}>
        <h3>Unable to load ticket</h3>
        <p>{error?.response?.data?.message || error?.message || 'Ticket not found or network error.'}</p>
        <Link to="/tickets" className={styles.backLink}>← Return to tickets</Link>
      </div>
    );
  }

  if (!ticket) return null;

  const ticketCode = formatTicketId(ticket.id);
  const dateMeta = formatHeaderDateTime(ticket.created_at);
  const channel = ticket.source || 'Email';

  return (
    <div className={styles.pageContainer} aria-label="Ticket Details">
      {activeToast?.message && (
        <div
          className={`${styles.toastBanner} ${activeToast.type === 'error' ? styles.toastBannerError : styles.toastBannerSuccess}`}
          role="status"
        >
          <Icon name={activeToast.type === 'error' ? 'alert-circle' : 'check-circle'} size={16} />
          <span>{activeToast.message}</span>
          <button
            type="button"
            className={styles.toastCloseBtn}
            onClick={() => {
              setDismissedToastMsg(activeToast.message);
              navigate(location.pathname + location.search, { replace: true, state: null });
            }}
            aria-label="Dismiss notification"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
      {/* Top Header */}
      <div className={styles.topHeader}>
        <div className={styles.headerLeft}>
          <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
            <Link to="/tickets" className={styles.breadcrumbLink}>Tickets</Link>
            <span className={styles.breadcrumbDivider}>/</span>
            <span className={styles.breadcrumbCurrent}>{ticketCode}</span>
          </nav>
          <h1 className={styles.subjectTitle}>{ticket.title}</h1>
          <p className={styles.metaSubtext}>
            {ticketCode} · {dateMeta} · {channel}
          </p>
        </div>

        <div className={styles.headerRight}>
          {ticketPermissions.canEdit && (
            <Link
              to={`/tickets/${ticket.id}/edit`}
              className={styles.editButton}
            >
              Edit ticket
            </Link>
          )}
        </div>
      </div>

      {/* 3-Column Layout */}
      <div className={styles.columnsGrid}>
        {/* Left Column: Context & AI assistance */}
        <aside className={styles.leftColumn}>
          <TicketContextCard ticket={ticket} />

          {/* AI Assistance and AI Reply Draft strictly follow ai_tools permission & AI settings */}
          {ticketPermissions.canViewAi && isAiEnabled && (
            <>
              <AiAssistancePanel ticket={ticket} />
              {isReplyDraftEnabled && (
                <AiReplyDraft
                  ticket={ticket}
                  onUseDraft={(draft) => setDraftToUse(draft)}
                />
              )}
              {canViewKb && <AiKbRecommendations ticket={ticket} />}
            </>
          )}
        </aside>

        {/* Middle Column: Conversation & Composer */}
        <main className={styles.middleColumn}>
          <TicketCsatCard ticket={ticket} />
          <ConversationThread
            ticket={ticket}
            draftText={draftToUse}
            onDraftCleared={() => setDraftToUse('')}
          />
        </main>

        {/* Right Column: Customer & Ticket info */}
        <aside className={styles.rightColumn}>
          <CustomerCard ticket={ticket} />
          <TicketInfoCard ticket={ticket} isStaff={isStaff} />
        </aside>
      </div>
    </div>
  );
}
