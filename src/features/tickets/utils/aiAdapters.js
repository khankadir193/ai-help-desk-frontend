/**
 * Pure adapters for normalizing backend AI suggestion payloads and ranking
 * Knowledge Base articles for a ticket.
 */

/**
 * Normalize backend AI summary response (`{ mainIssue, details[], troubleshootingDone[], currentStatus, nextSteps[], ticketStatus }`)
 * with backward compatibility for legacy `{ summary, sentiment }` shapes.
 *
 * @param {object|null|undefined} suggestionOrResult
 */
export function normalizeAiSummaryResult(suggestionOrResult) {
  const result = suggestionOrResult?.result ?? suggestionOrResult ?? null;
  if (!result || typeof result !== 'object') {
    return {
      mainIssue: null,
      details: [],
      troubleshootingDone: [],
      currentStatus: null,
      nextSteps: [],
      ticketStatus: null,
      sentiment: null,
      hasContent: false,
    };
  }

  const mainIssue =
    typeof result.mainIssue === 'string' && result.mainIssue.trim()
      ? result.mainIssue.trim()
      : typeof result.summary === 'string' && result.summary.trim()
        ? result.summary.trim()
        : null;

  const currentStatus =
    typeof result.currentStatus === 'string' && result.currentStatus.trim()
      ? result.currentStatus.trim()
      : null;

  const ticketStatus =
    typeof result.ticketStatus === 'string' && result.ticketStatus.trim()
      ? result.ticketStatus.trim()
      : null;

  const sentiment =
    typeof result.sentiment === 'string' && result.sentiment.trim()
      ? result.sentiment.trim()
      : null;

  const toCleanList = (arr) =>
    Array.isArray(arr)
      ? arr.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
      : [];

  const details = toCleanList(result.details);
  const troubleshootingDone = toCleanList(result.troubleshootingDone);
  const nextSteps = toCleanList(result.nextSteps);

  const hasContent = Boolean(
    mainIssue ||
      currentStatus ||
      details.length > 0 ||
      troubleshootingDone.length > 0 ||
      nextSteps.length > 0,
  );

  return {
    mainIssue,
    details,
    troubleshootingDone,
    currentStatus,
    nextSteps,
    ticketStatus,
    sentiment,
    hasContent,
  };
}

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'your', 'have', 'been', 'will', 'when',
  'what', 'where', 'which', 'about', 'after', 'before', 'into', 'cannot',
  'could', 'would', 'should', 'there', 'their', 'they', 'them', 'then',
  'issue', 'help', 'ticket', 'error', 'failed', 'failing', 'unable',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

/**
 * Rank published KB articles for a ticket using category match, tag overlap,
 * and title/summary keyword overlap. Only returns articles with positive overlap.
 *
 * @param {Array<object>} articles
 * @param {object|null|undefined} ticket
 * @param {number} [limit=3]
 * @returns {Array<object>}
 */
export function rankKbArticlesForTicket(articles, ticket, limit = 3) {
  if (!Array.isArray(articles) || articles.length === 0 || !ticket) return [];

  const ticketCategory = String(ticket.category?.name || ticket.category_name || '')
    .trim()
    .toLowerCase();
  const ticketTags = new Set(
    (Array.isArray(ticket.tags) ? ticket.tags : [])
      .map((t) => String(t).trim().toLowerCase())
      .filter(Boolean),
  );
  const titleWords = new Set(tokenize(ticket.title));

  const scored = articles
    .map((article) => {
      let score = 0;
      const articleCategory = String(article.category || article.category_name || '')
        .trim()
        .toLowerCase();
      const articleTags = (Array.isArray(article.tags) ? article.tags : [])
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean);

      if (ticketCategory && articleCategory) {
        if (articleCategory === ticketCategory) {
          score += 5;
        } else if (
          articleCategory.includes(ticketCategory) ||
          ticketCategory.includes(articleCategory)
        ) {
          score += 3;
        }
      }

      for (const tag of articleTags) {
        if (ticketTags.has(tag)) {
          score += 3;
        } else if (titleWords.has(tag)) {
          score += 2;
        }
      }

      const articleWords = new Set([
        ...tokenize(article.title),
        ...tokenize(article.summary),
      ]);
      for (const word of titleWords) {
        if (articleWords.has(word)) {
          score += 2;
        }
      }

      return { article, score };
    })
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Number(b.article.view_count || 0) - Number(a.article.view_count || 0);
  });

  return scored.slice(0, limit).map((entry) => entry.article);
}
