import {
  GENRES,
  type Genre,
  PLATFORMS,
  type Platform,
  RELEASE_TYPES,
  type ReleaseType,
} from '@ott/shared';
import { memo, useId, useState } from 'react';

import { PLATFORM_LABELS, RELEASE_TYPE_LABELS } from '../../data-access/release.view-model';
import { Button } from '../../ui/button.component';
import { CheckboxGroup } from './checkbox-group.component';
import type { ReleaseQueryChanges } from './use-release-list-query.hook';

export interface FilterPanelProps {
  readonly platform: readonly Platform[];
  readonly type: readonly ReleaseType[];
  readonly genre: readonly Genre[];
  readonly onChange: (changes: ReleaseQueryChanges) => void;
}

const platformLabel = (platform: Platform) => PLATFORM_LABELS[platform];
const typeLabel = (releaseType: ReleaseType) => RELEASE_TYPE_LABELS[releaseType];
const genreLabel = (genre: Genre) => genre;

function FilterPanelComponent({ platform, type, genre, onChange }: FilterPanelProps) {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="md:hidden">
        <Button
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => {
            setIsOpen((current) => !current);
          }}
        >
          Filters
        </Button>
      </div>
      <div
        id={panelId}
        className={`${isOpen ? 'flex' : 'hidden'} flex-col gap-6 rounded-md bg-surface p-4 md:flex md:bg-transparent md:p-0`}
      >
        <h2 className="text-lg font-bold">Filters</h2>
        <CheckboxGroup
          legend="Platform"
          options={PLATFORMS}
          selected={platform}
          labelFor={platformLabel}
          onChange={(selected) => {
            onChange({ platform: selected });
          }}
        />
        <CheckboxGroup
          legend="Type"
          options={RELEASE_TYPES}
          selected={type}
          labelFor={typeLabel}
          onChange={(selected) => {
            onChange({ type: selected });
          }}
        />
        <CheckboxGroup
          legend="Genre"
          options={GENRES}
          selected={genre}
          labelFor={genreLabel}
          onChange={(selected) => {
            onChange({ genre: selected });
          }}
        />
      </div>
    </div>
  );
}

export const FilterPanel = memo(FilterPanelComponent);
