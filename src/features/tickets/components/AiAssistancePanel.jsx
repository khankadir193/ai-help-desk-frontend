import { useEffect } from 'react';
import {
  useAiSummary,
  useGenerateSummary,
  useAiClassification,
  useClassifyTicket,
  useAiPrioritySuggestion,
} from '../hooks/useTickets';
import { normalizeAiSummaryResult } from '../utils/aiAdapters';
import { getErrorMessage } from '../../../utils/errorHandler';
import Spinner from '../../../components/feedback/Spinner/Spinner';
import Icon from '../../../components/Icon/Icon';
import styles from './AiAssistancePanel.module.css';

export default function AiAssistancePanel({ ticket }) {
  const ticketId = ticket?.id;
  const { data: summaryData } = useAiSummary(ticketId);
  const { data: classData } = useAiClassification(ticketId);
  const { data: priorityData } = useAiPrioritySuggestion(ticketId);

  const generateSummaryMutation = useGenerateSummary();
  const classifyMutation = useClassifyTicket();

  const isGenerating = generateSummaryMutation.isPending || classifyMutation.isPending;

  // Auto-generate summary if not available
  useEffect(() => {
    if (ticketId && !summaryData && !generateSummaryMutation.isPending && !generateSummaryMutation.isSuccess) {
      generateSummaryMutation.mutate({ id: ticketId });
    }
  }, [ticketId]); // eslint-disable-line react-hooks/exhaustive-deps

  const normalized = normalizeAiSummaryResult(summaryData);
  const summaryText = normalized.mainIssue || ticket?.ai_summary || null;
  const suggestedCategory =
    classData?.result?.suggestedCategory ||
    ticket?.category?.name ||
    ticket?.category_name ||
    'Uncategorized';
  const suggestedPriority =
    priorityData?.result?.suggestedPriority ||
    classData?.result?.suggestedPriority ||
    ticket?.priority ||
    'MEDIUM';

  const currentCategoryName = ticket?.category?.name || ticket?.category_name || null;
  const matchesCurrentSettings =
    (!classData?.result?.suggestedCategory ||
      (currentCategoryName &&
        currentCategoryName.toLowerCase() === classData.result.suggestedCategory.toLowerCase())) &&
    (!priorityData?.result?.suggestedPriority ||
      (ticket?.priority &&
        ticket.priority.toUpperCase() === priorityData.result.suggestedPriority.toUpperCase()));

  return (
    <div className={styles.card} aria-label="AI assistance">
      <div className={styles.header}>
        <h3 className={styles.title}>
          <Icon name="sparkle" size={15} className={styles.titleIcon} />
          <span>AI assistance</span>
        </h3>
        {isGenerating && <Spinner size="sm" />}
      </div>

      <div className={styles.content}>
        {generateSummaryMutation.isError && !isGenerating && !summaryText ? (
          <p className={styles.mutedText}>
            {getErrorMessage(generateSummaryMutation.error)}
          </p>
        ) : summaryText ? (
          <p className={styles.summaryLine}>
            <strong className={styles.summaryLabel}>AI summary:</strong> {summaryText}
          </p>
        ) : isGenerating ? (
          <p className={styles.mutedText}>Analyzing conversation...</p>
        ) : (
          <p className={styles.summaryLine}>
            <strong className={styles.summaryLabel}>AI summary:</strong>{' '}
            {ticket?.description ? `${ticket.description.slice(0, 100)}...` : 'Pending ticket analysis.'}
          </p>
        )}

        {normalized.currentStatus && (
          <p className={styles.summaryLine}>
            <strong className={styles.summaryLabel}>Current status:</strong> {normalized.currentStatus}
          </p>
        )}

        {normalized.details.length > 0 && (
          <div className={styles.listSection}>
            <strong className={styles.summaryLabel}>Key details:</strong>
            <ul className={styles.compactList}>
              {normalized.details.slice(0, 3).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {normalized.troubleshootingDone.length > 0 && (
          <div className={styles.listSection}>
            <strong className={styles.summaryLabel}>Troubleshooting done:</strong>
            <ul className={styles.compactList}>
              {normalized.troubleshootingDone.slice(0, 3).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {normalized.nextSteps.length > 0 && (
          <div className={styles.listSection}>
            <strong className={styles.summaryLabel}>Next steps:</strong>
            <ul className={styles.compactList}>
              {normalized.nextSteps.slice(0, 3).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {normalized.sentiment && (
          <p className={styles.sentimentLine}>
            <strong>AI sentiment:</strong> <span className={styles.sentimentValue}>{normalized.sentiment}</span>
          </p>
        )}

        <div className={styles.suggestionsBlock}>
          <p className={styles.suggestionText}>
            <strong>AI suggestions:</strong> {suggestedCategory} · {suggestedPriority}.
          </p>
          <p className={styles.matchSubtext}>
            {matchesCurrentSettings
              ? 'Matches current settings.'
              : 'Advisory suggestion · Review before applying.'}
          </p>
        </div>
      </div>
    </div>
  );
}
