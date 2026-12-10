import { BrowserRouter } from 'react-router';

import { AppShell } from './app-shell.component';
import { AppRoutes } from './app-router';

export const APP_NAME = 'OTT Release Tracker';
export const APP_TAGLINE = 'Upcoming on Netflix, JioHotstar and SonyLIV';

export function App() {
  return (
    <BrowserRouter>
      <AppShell appName={APP_NAME} tagline={APP_TAGLINE}>
        <AppRoutes />
      </AppShell>
    </BrowserRouter>
  );
}
