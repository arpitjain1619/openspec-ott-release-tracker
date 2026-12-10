import { useEffect, useId, useRef } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';

import { FOCUS_RING } from '../../ui/focus-ring';
import { useDocumentTitle } from '../../ui/use-document-title.hook';
import { useTodayUtc } from '../../ui/use-today-utc.hook';
import { backHrefFrom } from '../releases/back-link';
import { buildListRows } from './list-rows';
import { ListManager } from './list-manager.component';
import { ListTabs, panelIdOf, tabIdOf } from './list-tabs.component';
import { ListView, type ListViewState } from './list-view.component';
import { type ListReleasesState, useListReleases } from './use-list-releases.hook';
import { useWatchlists } from './watchlist-context';
import { MAX_LISTS, type WatchlistEntry } from './watchlist';

const LIST_PARAM = 'list';

function toViewState(
  state: ListReleasesState,
  entries: readonly WatchlistEntry[],
  today: string,
): ListViewState {
  switch (state.status) {
    case 'idle':
      return { status: 'empty' };
    case 'success':
      return { status: 'success', rows: buildListRows(entries, state.releases, today) };
    default:
      return state;
  }
}

/** Smart container for "/my-lists" (design D5). */
export function MyListsPageContainer() {
  const { lists, createList, renameList, deleteList, removeEntry } = useWatchlists();
  const [searchParams, setSearchParams] = useSearchParams();
  // Router state holds the release list view to return to; keep it on list switches.
  const { state: routerState } = useLocation() as { state: unknown };
  const requestedId = searchParams.get(LIST_PARAM);
  const selected = lists.find((list) => list.id === requestedId) ?? lists[0] ?? null;
  const { state, retry } = useListReleases(selected?.id ?? null, selected?.entries ?? []);
  const today = useTodayUtc();
  const idPrefix = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pageHeadingRef = useRef<HTMLHeadingElement>(null);
  const shouldFocusAfterDelete = useRef(false);
  useDocumentTitle('My lists');

  const selectList = (listId: string | null, replace = false) => {
    setSearchParams(listId === null ? {} : { [LIST_PARAM]: listId }, {
      replace,
      state: routerState,
    });
  };

  // Keep the URL naming the list actually shown (unknown or missing id -> first list).
  useEffect(() => {
    const shownId = selected?.id ?? null;
    if (shownId !== requestedId) {
      setSearchParams(shownId === null ? {} : { [LIST_PARAM]: shownId }, {
        replace: true,
        state: routerState,
      });
    }
  }, [selected?.id, requestedId, setSearchParams, routerState]);

  // A confirmed delete removes the focused control; continue from the next list's heading.
  useEffect(() => {
    if (!shouldFocusAfterDelete.current) return;
    shouldFocusAfterDelete.current = false;
    (headingRef.current ?? pageHeadingRef.current)?.focus();
  }, [selected?.id]);

  const manager = (
    <ListManager
      selected={selected}
      canCreate={lists.length < MAX_LISTS}
      onCreate={(name) => {
        const result = createList(name);
        if (!result.ok) return result.reason;
        selectList(result.listId ?? null);
        return null;
      }}
      onRename={(listId, name) => {
        const result = renameList(listId, name);
        return result.ok ? null : result.reason;
      }}
      onDelete={(listId) => {
        shouldFocusAfterDelete.current = true;
        deleteList(listId);
        selectList(lists.find((list) => list.id !== listId)?.id ?? null, true);
      }}
    />
  );

  return (
    <section aria-labelledby={`${idPrefix}-title`} className="flex flex-col gap-4">
      <Link
        to={backHrefFrom(routerState)}
        className={`w-fit rounded text-sm font-semibold text-ink underline-offset-4 hover:underline ${FOCUS_RING}`}
      >
        ← Back to releases
      </Link>
      <h1
        ref={pageHeadingRef}
        id={`${idPrefix}-title`}
        tabIndex={-1}
        className="text-2xl font-black focus:outline-none md:text-3xl"
      >
        My lists
      </h1>
      {selected === null ? (
        <>
          <p className="max-w-prose text-muted">
            Lists let you group upcoming releases, for example &ldquo;Weekend movies&rdquo; or
            &ldquo;Family&rdquo;. Create a list, then use the bookmark on any release to save it.
            Lists are kept in this browser only.
          </p>
          {manager}
        </>
      ) : (
        <>
          <ListTabs
            lists={lists}
            selectedId={selected.id}
            idPrefix={idPrefix}
            onSelect={(listId) => {
              selectList(listId);
            }}
          />
          {manager}
          <div
            role="tabpanel"
            id={panelIdOf(idPrefix)}
            aria-labelledby={tabIdOf(idPrefix, selected.id)}
            className="flex flex-col gap-3"
          >
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold focus:outline-none">
              {selected.name}
            </h2>
            <ListView
              listName={selected.name}
              state={toViewState(state, selected.entries, today)}
              headingRef={headingRef}
              onRemove={(releaseId) => {
                removeEntry(selected.id, releaseId);
              }}
              onRetry={retry}
            />
          </div>
        </>
      )}
    </section>
  );
}
