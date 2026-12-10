import { LIST_NAME_MAX_LENGTH, MAX_LISTS, type Refusal } from './watchlist';

/** Visitor-facing text for every refusal, shared by the save menu and list manager. */
export const REFUSAL_MESSAGES: Readonly<Record<Refusal, string>> = {
  empty: 'Enter a list name.',
  'too-long': `Use ${String(LIST_NAME_MAX_LENGTH)} characters or fewer.`,
  duplicate: 'You already have a list with that name.',
  'too-many-lists': `You can have up to ${String(MAX_LISTS)} lists.`,
  'list-full': 'This list is full.',
  'unknown-list': 'That list no longer exists.',
};
