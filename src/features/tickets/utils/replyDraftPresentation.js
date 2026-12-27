const FALLBACK_DRAFT = 'Hi there, thanks for reaching out. We are reviewing your request and will follow up shortly with resolution steps.';

export function getReplyDraftPresentation(draftData, mutation = {}) {
  const generatedDraft = draftData?.result?.draft;
  const hasGeneratedDraft = typeof generatedDraft === 'string' && generatedDraft.trim().length > 0;
  const { isPending, isError, error } = mutation;
  const status = error?.response?.status ?? error?.status;

  return {
    draftText: hasGeneratedDraft ? generatedDraft : FALLBACK_DRAFT,
    badge: isPending ? 'Generating…' : hasGeneratedDraft ? 'AI-generated' : 'Template fallback',
    disclaimer: isPending
      ? 'Review the draft before sending. Never auto-sent.'
      : hasGeneratedDraft
        ? 'AI-generated · Verify billing facts before sending. Never auto-sent.'
        : 'Template fallback · Review and personalize before sending. Never auto-sent.',
    errorMessage: !isPending && isError && !hasGeneratedDraft
      ? status === 429
        ? 'AI rate limit reached. Please wait before trying again; you can review this template instead.'
        : 'AI draft is unavailable right now. You can review this template instead.'
      : '',
  };
}
