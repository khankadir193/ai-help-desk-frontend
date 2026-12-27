export function getTicketInfoNames(ticket) {
  return {
    agentName: ticket.assigned_agent?.name || ticket.assigned_agent_name || null,
    categoryName: ticket.category?.name || ticket.category_name || 'General',
  };
}
