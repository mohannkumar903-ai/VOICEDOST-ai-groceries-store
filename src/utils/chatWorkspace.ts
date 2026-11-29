import { ChatMessage, ChatMode } from '../types';

export const CHAT_THREADS_STORAGE_KEY = 'voicedost_chat_threads_v1';
export const CHAT_CUSTOM_INSTRUCTIONS_KEY = 'voicedost_chat_custom_instructions_v1';

export interface ChatThread {
  id: string;
  title: string;
  mode: ChatMode;
  messages: ChatMessage[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatModeOption {
  id: ChatMode;
  label: string;
  shortDesc: string;
}

export const CHAT_MODE_OPTIONS: readonly ChatModeOption[] = [
  { id: 'fast', label: 'Instant', shortDesc: 'Quick answers & store actions' },
  { id: 'deep-think', label: 'Deep Think', shortDesc: 'Step-by-step reasoning & planning' },
  { id: 'chef-recipe', label: 'Chef', shortDesc: 'Recipes & ingredient lists' },
  { id: 'budget-planner', label: 'Budget ₹', shortDesc: 'Smart Indian ₹ savings plans' },
] as const;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export function createWelcomeMessage(welcomeText: string): ChatMessage {
  return {
    id: 'welcome-1',
    role: 'assistant',
    text: welcomeText,
    timestamp: new Date().toISOString(),
  };
}

export function createNewChatThread(
  welcomeText: string,
  mode: ChatMode = 'fast',
  nowIso = new Date().toISOString()
): ChatThread {
  return {
    id: `thread-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New chat',
    mode,
    messages: [createWelcomeMessage(welcomeText)],
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function deriveThreadTitle(messages: ChatMessage[], fallback = 'New chat'): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim().length > 0);
  if (!firstUser) return fallback;
  const cleaned = firstUser.text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41).trimEnd()}...`;
}

export function upsertChatThread(threads: ChatThread[], updated: ChatThread): ChatThread[] {
  const without = threads.filter((t) => t.id !== updated.id);
  const combined = [updated, ...without];
  return sortChatThreads(combined).slice(0, 25);
}

export function sortChatThreads(threads: ChatThread[]): ChatThread[] {
  return [...threads].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function togglePinChatThread(threads: ChatThread[], threadId: string): ChatThread[] {
  return sortChatThreads(
    threads.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t))
  );
}

export function deleteChatThread(threads: ChatThread[], threadId: string): ChatThread[] {
  return threads.filter((t) => t.id !== threadId);
}

export function filterChatThreads(threads: ChatThread[], query: string): ChatThread[] {
  const q = query.trim().toLowerCase();
  if (!q) return sortChatThreads(threads);
  return sortChatThreads(
    threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    )
  );
}

export function loadChatThreads(storage: StorageLike | null | undefined): ChatThread[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CHAT_THREADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortChatThreads(
      parsed.filter(
        (item): item is ChatThread =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Array.isArray(item.messages) &&
          item.messages.length > 0
      )
    );
  } catch {
    return [];
  }
}

export function saveChatThreads(
  storage: StorageLike | null | undefined,
  threads: ChatThread[]
): void {
  if (!storage) return;
  try {
    // Strip large inline image previews before persisting to keep localStorage lightweight
    const sanitized = threads.slice(0, 20).map((t) => ({
      ...t,
      messages: t.messages.slice(-30).map((m) => {
        const { imagePreview: _img, ...rest } = m;
        return rest;
      }),
    }));
    storage.setItem(CHAT_THREADS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomInstructions(storage: StorageLike | null | undefined): string {
  if (!storage) return '';
  try {
    return (storage.getItem(CHAT_CUSTOM_INSTRUCTIONS_KEY) || '').slice(0, 400);
  } catch {
    return '';
  }
}

export function saveCustomInstructions(
  storage: StorageLike | null | undefined,
  instructions: string
): void {
  if (!storage) return;
  try {
    storage.setItem(CHAT_CUSTOM_INSTRUCTIONS_KEY, instructions.trim().slice(0, 400));
  } catch {
    // Ignore storage errors
  }
}

export function sliceMessagesForRegenerate(
  messages: ChatMessage[],
  assistantMessageId: string
): { historyBeforeUser: ChatMessage[]; userMessage: ChatMessage } | null {
  const idx = messages.findIndex((m) => m.id === assistantMessageId && m.role === 'assistant');
  if (idx <= 0) return null;

  for (let i = idx - 1; i >= 0; i--) {
    if (messages[i].role === 'user') {
      return {
        historyBeforeUser: messages.slice(0, i),
        userMessage: messages[i],
      };
    }
  }
  return null;
}

export function sliceMessagesForEdit(
  messages: ChatMessage[],
  userMessageId: string
): ChatMessage[] | null {
  const idx = messages.findIndex((m) => m.id === userMessageId && m.role === 'user');
  if (idx < 0) return null;
  return messages.slice(0, idx);
}

export function exportChatThreadToMarkdown(thread: ChatThread): string {
  const lines: string[] = [
    `# ${thread.title}`,
    `Mode: ${thread.mode} | Updated: ${thread.updatedAt}`,
    '',
  ];
  for (const msg of thread.messages) {
    const speaker = msg.role === 'user' ? 'You' : 'VOICE DOST AI';
    lines.push(`### ${speaker}`);
    lines.push(msg.text);
    if (msg.executedSteps && msg.executedSteps.length > 0) {
      lines.push('');
      lines.push('Actions taken:');
      for (const step of msg.executedSteps) {
        lines.push(`- ${step}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n').trim() + '\n';
}

export type MarkdownBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed);
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Safe, zero-HTML Markdown block parser for ChatGPT-style assistant responses.
 * Supports headings, bullet/numbered lists, paragraphs, and GFM-style tables.
 */
export function parseChatMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Heading (## or ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length <= 2 ? 2 : 3,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join consecutive plain text lines)
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}
