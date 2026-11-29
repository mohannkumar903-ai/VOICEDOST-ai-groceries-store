import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNewChatThread,
  deleteChatThread,
  deriveThreadTitle,
  exportChatThreadToMarkdown,
  filterChatThreads,
  loadChatThreads,
  loadCustomInstructions,
  parseChatMarkdown,
  saveChatThreads,
  saveCustomInstructions,
  sliceMessagesForEdit,
  sliceMessagesForRegenerate,
  StorageLike,
  togglePinChatThread,
  upsertChatThread,
} from './chatWorkspace';
import { ChatMessage } from '../types';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test('ChatThread lifecycle supports creation, auto-titling, pinning, search, deletion, and persistence', () => {
  const storage = createMemoryStorage();
  const t1 = createNewChatThread('Welcome!', 'fast', '2026-11-29T08:00:00.000Z');
  const t2 = createNewChatThread('Welcome!', 'deep-think', '2026-11-29T09:00:00.000Z');
  t2.messages.push({
    id: 'u1',
    role: 'user',
    text: 'Plan a vegetarian high-protein dinner under ₹600 for 4 people',
    timestamp: '2026-11-29T09:01:00.000Z',
  });
  t2.title = deriveThreadTitle(t2.messages);
  assert.ok(t2.title.startsWith('Plan a vegetarian high-protein'));
  assert.ok(t2.title.length <= 44);

  let list = upsertChatThread([], t1);
  list = upsertChatThread(list, t2);
  assert.equal(list[0].id, t2.id);

  // Pinning t1 moves it above newer t2
  list = togglePinChatThread(list, t1.id);
  assert.equal(list[0].id, t1.id);
  assert.equal(list[0].pinned, true);

  // Search matches title/message content
  const found = filterChatThreads(list, 'vegetarian');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, t2.id);

  // Persistence round-trip strips heavy imagePreview
  t2.messages[1].imagePreview = 'data:image/png;base64,HUGE_STRING';
  saveChatThreads(storage, list);
  const reloaded = loadChatThreads(storage);
  assert.equal(reloaded.length, 2);
  assert.equal(reloaded.find((x) => x.id === t2.id)?.messages[1].imagePreview, undefined);

  // Deletion
  const afterDelete = deleteChatThread(list, t1.id);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, t2.id);
});

test('Custom instructions persist cleanly with length clamping', () => {
  const storage = createMemoryStorage();
  saveCustomInstructions(storage, '  Vegetarian family of 4, prefer organic  ');
  assert.equal(loadCustomInstructions(storage), 'Vegetarian family of 4, prefer organic');
});

test('sliceMessagesForRegenerate and sliceMessagesForEdit compute exact conversation branches', () => {
  const msgs: ChatMessage[] = [
    { id: 'w1', role: 'assistant', text: 'Welcome', timestamp: '2026-11-29T08:00:00Z' },
    { id: 'u1', role: 'user', text: 'Show ice creams', timestamp: '2026-11-29T08:01:00Z' },
    { id: 'a1', role: 'assistant', text: 'Here are ice creams', timestamp: '2026-11-29T08:01:05Z' },
    { id: 'u2', role: 'user', text: 'Add Kwality Walls', timestamp: '2026-11-29T08:02:00Z' },
    { id: 'a2', role: 'assistant', text: 'Added!', timestamp: '2026-11-29T08:02:05Z' },
  ];

  const regen = sliceMessagesForRegenerate(msgs, 'a2');
  assert.ok(regen);
  assert.equal(regen.userMessage.id, 'u2');
  assert.equal(regen.historyBeforeUser.length, 3);

  const editSlice = sliceMessagesForEdit(msgs, 'u1');
  assert.ok(editSlice);
  assert.equal(editSlice.length, 1);
  assert.equal(editSlice[0].id, 'w1');
});

test('parseChatMarkdown parses headings, lists, paragraphs, and Markdown tables cleanly', () => {
  const md = [
    '### Weekly Plan',
    'Here is a **protein-rich** menu with `₹480` total:',
    '- Paneer Bhurji',
    '- Dal Tadka',
    '',
    '1. Soak dal',
    '2. Cook paneer',
    '',
    '| Item | Price |',
    '| --- | --- |',
    '| Amul Paneer | ₹95 |',
    '| Toor Dal | ₹165 |',
  ].join('\n');

  const blocks = parseChatMarkdown(md);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'ul');
  if (blocks[2].type === 'ul') assert.equal(blocks[2].items.length, 2);
  assert.equal(blocks[3].type, 'ol');
  if (blocks[3].type === 'ol') assert.equal(blocks[3].items.length, 2);
  assert.equal(blocks[4].type, 'table');
  if (blocks[4].type === 'table') {
    assert.deepEqual(blocks[4].headers, ['Item', 'Price']);
    assert.equal(blocks[4].rows.length, 2);
  }
});

test('exportChatThreadToMarkdown outputs clean Markdown transcript', () => {
  const thread = createNewChatThread('Hello!', 'chef-recipe', '2026-11-29T08:00:00Z');
  thread.title = 'Paneer Butter Masala';
  thread.messages.push({
    id: 'u1',
    role: 'user',
    text: 'Give me ingredients',
    timestamp: '2026-11-29T08:01:00Z',
  });
  const exported = exportChatThreadToMarkdown(thread);
  assert.ok(exported.includes('# Paneer Butter Masala'));
  assert.ok(exported.includes('### You'));
  assert.ok(exported.includes('Give me ingredients'));
});
