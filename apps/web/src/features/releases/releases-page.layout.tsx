import { memo, type ReactNode, type Ref } from 'react';

export interface ReleasesPageLayoutProps {
  readonly headingRef: Ref<HTMLHeadingElement>;
  readonly filters: ReactNode;
  readonly toolbar: ReactNode;
  readonly status: ReactNode;
  readonly results: ReactNode;
  readonly pagination: ReactNode;
}

export const RELEASES_HEADING = 'Upcoming releases';

/** Mobile: filters stack above results. From md: filters become a sidebar. */
function ReleasesPageLayoutComponent(props: ReleasesPageLayoutProps) {
  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-sidebar md:gap-8">
      <aside aria-label="Filters">{props.filters}</aside>
      <section aria-labelledby="releases-heading" className="flex min-w-0 flex-col gap-4">
        <h1
          id="releases-heading"
          ref={props.headingRef}
          tabIndex={-1}
          className="text-2xl font-bold focus:outline-none md:text-3xl"
        >
          {RELEASES_HEADING}
        </h1>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">{props.toolbar}</div>
        {props.status}
        {props.results}
        {props.pagination}
      </section>
    </div>
  );
}

export const ReleasesPageLayout = memo(ReleasesPageLayoutComponent);
