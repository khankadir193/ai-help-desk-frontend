import ticketService from '../services/ticketService';
import { TICKET_QUERY_KEYS } from '../hooks/useTickets';
import { can, getPermissionScope, getHomeRoute } from '../../../lib/accessControl';
import { getDefaultPage } from '../../../config/sections';
import { formatTicketId } from './ticketFormatters';

/**
 * Run post-creation steps (optional assignment, status, attachments) after
 * POST /tickets succeeds, invalidate related caches, and return the target
 * route plus a truthful toast payload.
 */
export async function finalizeTicketCreation({
  created,
  meta = {},
  user,
  queryClient,
}) {
  const ticket = created?.ticket ?? created?.data?.ticket ?? created;
  const newId = ticket?.id;
  const warnings = [];
  let latestTicket = ticket;

  if (newId) {
    if (can(user, 'assign_reassign_tickets') && meta.assignedAgentId) {
      try {
        latestTicket = await ticketService.updateTicketAssignment(newId, meta.assignedAgentId);
      } catch (err) {
        warnings.push(
          `assignment failed (${err?.response?.data?.message || err?.message || 'error'}).`
        );
      }
    }

    if (can(user, 'update_status') && meta.status && meta.status !== 'OPEN') {
      try {
        latestTicket = await ticketService.updateTicketStatus(newId, meta.status);
      } catch (err) {
        warnings.push(
          `status update failed (${err?.response?.data?.message || err?.message || 'error'}).`
        );
      }
    }

    const attachments = Array.isArray(meta.attachments) ? meta.attachments : [];
    if (attachments.length > 0) {
      let failedCount = 0;
      let lastAttachError = '';
      for (const att of attachments) {
        try {
          latestTicket = await ticketService.uploadAttachments(newId, [att]);
        } catch (err) {
          failedCount += 1;
          lastAttachError =
            err?.response?.data?.message || err?.message || 'upload error';
        }
      }
      if (failedCount > 0) {
        warnings.push(
          failedCount === attachments.length
            ? `${failedCount} ${failedCount === 1 ? 'attachment' : 'attachments'} failed to upload (${lastAttachError}).`
            : `${failedCount} of ${attachments.length} attachments failed to upload (${lastAttachError}).`
        );
      }
    }

    if (latestTicket?.id) {
      queryClient.setQueryData(TICKET_QUERY_KEYS.detail(newId), latestTicket);
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.lists() }),
      queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.counts() }),
      queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.detail(newId) }),
      queryClient.invalidateQueries({ queryKey: TICKET_QUERY_KEYS.agents() }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ]);
  }

  const code = newId ? formatTicketId(newId) : 'Ticket';
  const toast =
    warnings.length > 0
      ? {
          message: `${code} created, but ${warnings.join(' ')}`,
          type: 'error',
        }
      : {
          message: `${code} created successfully.`,
          type: 'success',
        };

  const viewScope = getPermissionScope(user, 'view_tickets');
  const canCreate = can(user, 'ticket_creation');
  const effectiveAgentId =
    latestTicket?.assigned_agent_id ?? latestTicket?.assigned_agent?.id ?? null;
  const userId = String(user?.id || '');
  const isCreator = Boolean(userId) && String(latestTicket?.created_by || '') === userId;
  const canViewCreated =
    Boolean(newId) &&
    (viewScope === 'ALL' ||
      (canCreate && isCreator) ||
      (viewScope === 'OWN' &&
        (String(latestTicket?.customer_id || '') === userId || isCreator)) ||
      (viewScope === 'ASSIGNED' &&
        Boolean(effectiveAgentId) &&
        String(effectiveAgentId) === userId));

  const destination = canViewCreated
    ? `/tickets/${newId}`
    : getDefaultPage('tickets', user) || getHomeRoute(user);

  return {
    ticket: latestTicket,
    newId,
    destination,
    toast,
    hasWarnings: warnings.length > 0,
  };
}
