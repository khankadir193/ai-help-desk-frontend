/** Do not mount automatic AI actions until the workspace setting is known. */
export function isAiEnabledForTicket(aiStatus) {
  return Boolean(aiStatus && aiStatus.ai_enabled !== false);
}
