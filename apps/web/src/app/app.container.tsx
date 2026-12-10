import { BrowserRouter } from 'react-router';

import { AppShell } from './app-shell.component';
import { AppRoutes } from './app-router';
import { useThemePreference } from './theme/use-theme-preference.hook';

export const APP_NAME = 'OTT Release Tracker';
export const APP_TAGLINE = 'Upcoming on Netflix, JioHotstar and SonyLIV';

export function App() {
  const { preference, setPreference } = useThemePreference();

  return (
    <BrowserRouter>
      <AppShell
        appName={APP_NAME}
        tagline={APP_TAGLINE}
        themePreference={preference}
        onThemeChange={setPreference}
      >
        <AppRoutes />
      </AppShell>
    </BrowserRouter>
  );
}
