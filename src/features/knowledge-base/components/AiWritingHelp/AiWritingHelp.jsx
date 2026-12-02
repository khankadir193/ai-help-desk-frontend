import { useState } from 'react';
import Icon from '../../../../components/Icon/Icon';
import Modal from '../../../../components/ui/Modal/Modal';
import Button from '../../../../components/ui/Button/Button';
import './AiWritingHelp.css';

export default function AiWritingHelp({
  suggestion = '',
  isAiGenerated = false,
  error = null,
  onInsertSuggestion,
  isLoading = false,
}) {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (isDismissed) {
    return (
      <div className="kb-ai-card kb-ai-card--dismissed">
        <button
          type="button"
          className="kb-ai-reopen-btn"
          onClick={() => setIsDismissed(false)}
        >
          <Icon name="sparkle" size={14} className="kb-ai-icon" />
          <span>Show AI writing help</span>
        </button>
      </div>
    );
  }

  const handleInsert = () => {
    if (!suggestion) return;
    onInsertSuggestion?.(suggestion);
    setIsPreviewOpen(false);
  };

  return (
    <>
      <div className="kb-ai-card">
        {/* Header */}
        <div className="kb-ai-card__header">
          <div className="kb-ai-card__title-group">
            <Icon name="sparkle" size={16} className="kb-ai-icon" />
            <span className="kb-ai-card__title">AI writing help</span>
          </div>
          {suggestion && (
            <span className="kb-ai-pill">
              {isAiGenerated ? 'AI-generated' : 'Suggested tip'}
            </span>
          )}
        </div>

        {/* Suggestion Bubble */}
        <div className="kb-ai-bubble">
          {isLoading ? (
            <p className="kb-ai-bubble__loading">Generating writing recommendation...</p>
          ) : error ? (
            <p className="kb-ai-bubble__loading" role="alert">{error}</p>
          ) : suggestion ? (
            <p className="kb-ai-bubble__text">
              <strong>{isAiGenerated ? 'AI suggestion:' : 'Suggestion:'}</strong> {suggestion}
            </p>
          ) : (
            <p className="kb-ai-bubble__loading">
              Enter an article title to generate a writing suggestion.
            </p>
          )}
        </div>

        {/* Notice */}
        <p className="kb-ai-card__notice">
          {isAiGenerated ? 'AI-generated · ' : ''}Review before inserting. Never auto-published.
        </p>

        {/* Action Buttons */}
        <div className="kb-ai-card__actions">
          <button
            type="button"
            className="kb-ai-btn kb-ai-btn--primary"
            onClick={() => setIsPreviewOpen(true)}
            disabled={isLoading || !suggestion}
          >
            Review suggestion
          </button>
          <button
            type="button"
            className="kb-ai-btn kb-ai-btn--secondary"
            onClick={() => setIsDismissed(true)}
          >
            Dismiss
          </button>
        </div>
      </div>

      {/* Review Modal */}
      {isPreviewOpen && (
        <Modal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          title="Review AI Writing Suggestion"
          maxWidth="540px"
        >
          <div className="kb-ai-modal-body">
            <div className="kb-ai-modal-callout">
              <span className="kb-ai-modal-badge">Recommended Addition</span>
              <p className="kb-ai-modal-text">{suggestion}</p>
            </div>
            <p className="kb-ai-modal-help">
              Inserting this suggestion will append it as a tip or guideline to your article draft. You can edit or format it freely before publishing.
            </p>
            <div className="kb-ai-modal-actions">
              <Button
                variant="secondary"
                onClick={() => setIsPreviewOpen(false)}
              >
                Reject
              </Button>
              <Button
                variant="primary"
                onClick={handleInsert}
              >
                Insert suggestion
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
