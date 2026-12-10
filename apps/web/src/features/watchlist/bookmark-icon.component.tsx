/** Outline when unsaved, filled when saved: the shape carries the state, not just colour. */
export function BookmarkIcon({ isFilled }: { readonly isFilled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-5 w-5"
      fill={isFilled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    >
      <path d="M6 3h12v18l-6-4.5L6 21z" />
    </svg>
  );
}
