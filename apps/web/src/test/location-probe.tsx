import { useLocation } from 'react-router';

/** Renders the current URL search so tests can assert on router state. */
export function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}
