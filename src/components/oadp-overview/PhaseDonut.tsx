import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Flex, FlexItem, Spinner, Title } from '@patternfly/react-core';

import { OUTCOME_DONUT_COLORS, SEGMENT_ORDER } from './constants';
import type { OutcomeBucket, PhaseDonutProps } from './types';

export function bucketAtAngleDeg(angleDeg: number, counts: Record<OutcomeBucket, number>): OutcomeBucket {
  const total = counts.ok + counts.fail + counts.active + counts.unknown;
  if (total <= 0) {
    return 'unknown';
  }
  const a = ((angleDeg % 360) + 360) % 360;
  let acc = 0;
  for (const key of SEGMENT_ORDER) {
    const n = counts[key];
    if (n <= 0) {
      continue;
    }
    const sweep = (n / total) * 360;
    const end = acc + sweep;
    if (a >= acc && a < end) {
      return key;
    }
    acc = end;
  }
  return SEGMENT_ORDER[SEGMENT_ORDER.length - 1];
}

export const PhaseDonut: React.FC<PhaseDonutProps> = ({
  title,
  counts,
  loading,
  selectedBucket,
  onOutcomeSelect,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const total = counts.ok + counts.fail + counts.active + counts.unknown;
  const segments: { key: OutcomeBucket; label: string }[] = [
    { key: 'ok', label: t('Completed') },
    { key: 'fail', label: t('Failed') },
    { key: 'active', label: t('In progress') },
    { key: 'unknown', label: t('Unknown') },
  ];

  let gradient = '';
  if (total === 0) {
    gradient = `${OUTCOME_DONUT_COLORS.unknown} 0% 100%`;
  } else {
    let acc = 0;
    const parts: string[] = [];
    for (const { key } of segments) {
      const n = counts[key];
      if (n <= 0) {
        continue;
      }
      const pct = (n / total) * 100;
      const start = acc;
      acc += pct;
      parts.push(`${OUTCOME_DONUT_COLORS[key]} ${start}% ${acc}%`);
    }
    gradient = parts.join(', ') || `${OUTCOME_DONUT_COLORS.unknown} 0% 100%`;
  }

  const onDonutClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (loading || total === 0) {
      return;
    }
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = e.clientX - (rect.left + rect.width / 2);
    const ny = e.clientY - (rect.top + rect.height / 2);
    const dist = Math.sqrt(nx * nx + ny * ny);
    const R = rect.width / 2;
    const ringRaw = getComputedStyle(el).getPropertyValue('--oadp-donut-ring').trim();
    const ringPx = ringRaw.endsWith('px') ? parseFloat(ringRaw) : 26;
    if (dist < R - ringPx || dist > R) {
      return;
    }
    const angleDeg = (Math.atan2(nx, -ny) * 180) / Math.PI;
    const bucket = bucketAtAngleDeg(angleDeg, counts);
    onOutcomeSelect(bucket);
  };

  return (
    <div className="oadp-console-plugin__donut-block">
      <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__donut-title">
        {title}
      </Title>
      {loading ? (
        <Spinner size="md" />
      ) : (
        <Flex alignItems={{ default: 'alignItemsCenter' }} gap={{ default: 'gapLg' }}>
          <FlexItem>
            <div
              className="oadp-console-plugin__donut oadp-console-plugin__donut--interactive"
              style={{ background: `conic-gradient(${gradient})` }}
              role="img"
              aria-label={`${title}: ${segments.map(({ key, label }) => `${label} ${counts[key]}`).join(', ')}. ${t('Filter by outcome')}.`}
              onClick={onDonutClick}
            />
          </FlexItem>
          <FlexItem>
            <ul className="oadp-console-plugin__donut-legend">
              {segments.map(({ key, label }) => (
                <li key={key} className="oadp-console-plugin__donut-legend-item">
                  <button
                    type="button"
                    className={`oadp-console-plugin__donut-legend-btn${selectedBucket === key ? ' oadp-console-plugin__donut-legend-btn--selected' : ''}`}
                    disabled={counts[key] === 0}
                    onClick={() => onOutcomeSelect(key)}
                    aria-label={`${t('Filter by outcome')}: ${label} (${counts[key]})`}
                  >
                    <span className="oadp-console-plugin__donut-swatch" style={{ background: OUTCOME_DONUT_COLORS[key] }} />
                    <span className="oadp-console-plugin__donut-legend-text">
                      {label}: {counts[key]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </FlexItem>
        </Flex>
      )}
    </div>
  );
};
