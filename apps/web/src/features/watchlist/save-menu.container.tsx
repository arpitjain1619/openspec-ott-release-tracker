import { SaveMenu, type SaveMenuVariant } from './save-menu.component';
import { useWatchlists } from './watchlist-context';
import { isListFull, MAX_LISTS } from './watchlist';

export interface SaveMenuContainerProps {
  readonly releaseId: number;
  readonly releaseTitle: string;
  readonly variant?: SaveMenuVariant;
}

export function SaveMenuContainer({
  releaseId,
  releaseTitle,
  variant = 'icon',
}: SaveMenuContainerProps) {
  const { lists, addEntry, removeEntry, createList } = useWatchlists();
  const entry = { id: releaseId, title: releaseTitle };

  return (
    <SaveMenu
      releaseTitle={releaseTitle}
      variant={variant}
      canCreate={lists.length < MAX_LISTS}
      lists={lists.map((list) => ({
        id: list.id,
        name: list.name,
        isChecked: list.entries.some((saved) => saved.id === releaseId),
        isFull: isListFull(list),
      }))}
      onToggle={(listId, isChecked) => {
        const result = isChecked ? addEntry(listId, entry) : removeEntry(listId, releaseId);
        return result.ok ? null : result.reason;
      }}
      onCreate={(name) => {
        const result = createList(name, entry);
        return result.ok ? null : result.reason;
      }}
    />
  );
}
