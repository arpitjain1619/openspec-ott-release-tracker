import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

// Each screen is its own chunk, loaded on first visit.
const ReleasesPage = lazy(() =>
  import('../features/releases/releases-page.container').then((module) => ({
    default: module.ReleasesPageContainer,
  })),
);
const ReleaseDetailPage = lazy(() =>
  import('../features/releases/release-detail-page.container').then((module) => ({
    default: module.ReleaseDetailPageContainer,
  })),
);

const MyListsPage = lazy(() =>
  import('../features/watchlist/my-lists-page.container').then((module) => ({
    default: module.MyListsPageContainer,
  })),
);

function PageLoading() {
  return (
    <p role="status" className="text-muted">
      Loading…
    </p>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<ReleasesPage />} />
        <Route path="/releases/:releaseId" element={<ReleaseDetailPage />} />
        <Route path="/my-lists" element={<MyListsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
