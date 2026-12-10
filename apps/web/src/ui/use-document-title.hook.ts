import { useEffect } from 'react';

export const APP_TITLE = 'OTT Release Tracker';

/** Sets the browser tab title for the current page, e.g. "Upcoming releases · OTT Release Tracker". */
export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = `${pageTitle} · ${APP_TITLE}`;
  }, [pageTitle]);
}
