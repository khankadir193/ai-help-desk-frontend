import { useNavigate } from 'react-router-dom';
import Avatar from '../../../../components/Avatar/Avatar';
import Button from '../../../../components/ui/Button/Button';
import getInitials from '../../utils/initials';
import { formatDuration } from '../../utils/formatters';
import { useAuth } from '../../../auth/hooks/useAuth';
import { canAccessRoute } from '../../../../lib/accessControl';
import { getErrorMessage, isForbiddenError } from '../../../../utils/errorHandler';
import './TeamTable.css';

/**
 * TeamTable — Team performance card on the Dashboard, gated by `reports_analytics`
 * (`view_reports`) and adapted by scope ('WORKSPACE' vs 'OWN').
 *
 * Uses only fields the dashboard API returns:
 *   { agent_id, agent_name, total_assigned, open, in_progress,
 *     resolved, closed, avg_first_response_hours }
 *
 * Solved     = resolved + closed
 * Active     = open + in_progress
 * Avg. reply = avg_first_response_hours (null renders as "–")
 */
export default function TeamTable({
  data = [],
  title,
  metaText,
  scope = 'WORKSPACE',
  emptyText,
  isLoading = false,
  error = null,
  onRetry,
}) {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const actor = user || role;

  // Hide quietly on 403 Forbidden (no raw error text, no Retry)
  if (error && isForbiddenError(error)) {
    return null;
  }

  const canOpenReports = canAccessRoute('/reports', actor);
  const canOpenTeamPerf = canAccessRoute('/team/performance', actor);
  const reportTarget = canOpenReports
    ? '/reports'
    : canOpenTeamPerf
      ? '/team/performance'
      : null;

  const isOwnScope = scope === 'OWN';
  const resolvedTitle = title || (isOwnScope ? 'Your performance' : 'Team performance');
  const resolvedMeta = metaText || (isOwnScope ? 'Own scope' : '');

  return (
    <div className="team-card">
      <div className="team-card__header">
        <div className="team-card__heading">
          <h3 className="team-card__title">{resolvedTitle}</h3>
          {resolvedMeta && (
            <span className="team-card__meta">{resolvedMeta}</span>
          )}
        </div>
        {!isLoading && !error && data && data.length > 0 && reportTarget && (
          <button
            type="button"
            className="team-card__full-report-btn"
            onClick={() => navigate(reportTarget)}
          >
            Full report
          </button>
        )}
      </div>

      {error ? (
        <div className="team-card__error" role="alert">
          <p className="team-card__error-text">{getErrorMessage(error)}</p>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      ) : isLoading ? (
        <div className="team-card__table-wrapper" aria-hidden="true">
          <table className="team-table">
            <thead>
              <tr>
                <th className="team-table__th team-table__th--agent">Agent</th>
                <th className="team-table__th team-table__th--metric">Solved</th>
                <th className="team-table__th team-table__th--metric">Active</th>
                <th className="team-table__th team-table__th--metric">Avg. reply</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(4)].map((_, i) => (
                <tr key={i} className="team-table__row team-table__row--skeleton">
                  <td className="team-table__td team-table__td--agent">
                    <div className="team-table__agent-cell">
                      <div className="team-table__skeleton-avatar" />
                      <div className="team-table__skeleton-name" />
                    </div>
                  </td>
                  <td className="team-table__td team-table__td--metric">
                    <div className="team-table__skeleton-stat" />
                  </td>
                  <td className="team-table__td team-table__td--metric">
                    <div className="team-table__skeleton-stat" />
                  </td>
                  <td className="team-table__td team-table__td--metric">
                    <div className="team-table__skeleton-stat" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !data || data.length === 0 ? (
        <p className="team-card__empty">{emptyText || 'No agents to show yet.'}</p>
      ) : (
        <div
          className="team-card__table-wrapper"
          tabIndex={0}
          role="region"
          aria-label="Team performance agents"
        >
          <table className="team-table">
            <thead>
              <tr>
                <th className="team-table__th team-table__th--agent">Agent</th>
                <th className="team-table__th team-table__th--metric">Solved</th>
                <th className="team-table__th team-table__th--metric">Active</th>
                <th className="team-table__th team-table__th--metric">Avg. reply</th>
              </tr>
            </thead>
            <tbody>
              {data.map((agent) => {
                const solved =
                  (agent.resolved ?? 0) + (agent.closed ?? 0);
                const active =
                  (agent.open ?? 0) + (agent.in_progress ?? 0);
                const avgReply = formatDuration(agent.avg_first_response_hours);

                return (
                  <tr key={agent.agent_id ?? agent.agent_name} className="team-table__row">
                    <td className="team-table__td team-table__td--agent">
                      <div className="team-table__agent-cell">
                        <Avatar initials={getInitials(agent.agent_name)} size="sm" />
                        <span className="team-table__agent-name" title={agent.agent_name}>
                          {agent.agent_name}
                        </span>
                      </div>
                    </td>
                    <td className="team-table__td team-table__td--metric tabular-nums">
                      {solved}
                    </td>
                    <td className="team-table__td team-table__td--metric tabular-nums">
                      {active}
                    </td>
                    <td className="team-table__td team-table__td--metric tabular-nums">
                      {avgReply}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
