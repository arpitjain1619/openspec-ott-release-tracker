/** Shared visible focus style (WCAG 2.4.7); one source so every control matches. */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';

/** Same ring, drawn on a sibling when a visually hidden `peer` input has keyboard focus. */
export const PEER_FOCUS_RING =
  'peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas';
