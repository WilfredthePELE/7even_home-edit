/**
 * Clean markdown from AI responses for plain text display
 */
export function cleanMarkdown(text: string): string {
  return text
    // Remove headers
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold/italic
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    // Remove horizontal rules
    .replace(/^---+$/gm, '')
    // Remove list markers
    .replace(/^[-*]\s+/gm, '• ')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`(.+?)`/g, '$1')
    // Clean up extra whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Clean text for voice synthesis (remove emojis, special chars)
 */
export function cleanForVoice(text: string): string {
  return cleanMarkdown(text)
    .replace(/[🆔🏠🛡️📶⚡]/g, '')
    .replace(/\(id:[^)]+\)/g, '')
    .replace(/[✅❌]/g, '')
    .replace(/[─│┌┐└┘├┤┬┴┼]/g, '')
    .replace(/[_~*`]/g, '')
    .trim();
}
