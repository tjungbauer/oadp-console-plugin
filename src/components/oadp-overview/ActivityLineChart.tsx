import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Flex } from '@patternfly/react-core';

import {
  CHART_DIM,
  TIMELINE_LINE_BACKUP,
  TIMELINE_LINE_FAILED_BACKUP,
  TIMELINE_LINE_FAILED_RESTORE,
  TIMELINE_LINE_RESTORE,
} from './constants';
import type { ActivityLineChartProps } from './types';

import { formatTimelineTick, polylinePoints, sumHistogramCounts } from './timeline-data';

export const ActivityLineChart: React.FC<ActivityLineChartProps> = ({
  backupCounts,
  restoreCounts,
  failedBackupCounts,
  failedRestoreCounts,
  windowStart,
  windowEnd,
  seriesVisibility,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const { w, h, pad } = CHART_DIM;
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const { backup: showB, restore: showR, failedBackup: showFB, failedRestore: showFR } = seriesVisibility;

  const visiblePeak = Math.max(
    showB ? Math.max(0, ...backupCounts) : 0,
    showR ? Math.max(0, ...restoreCounts) : 0,
    showFB ? Math.max(0, ...failedBackupCounts) : 0,
    showFR ? Math.max(0, ...failedRestoreCounts) : 0,
  );
  const maxVal = Math.max(1, visiblePeak);

  const backupPts = polylinePoints(backupCounts, maxVal, w, h, pad);
  const restorePts = polylinePoints(restoreCounts, maxVal, w, h, pad);
  const failedBackupPts = polylinePoints(failedBackupCounts, maxVal, w, h, pad);
  const failedRestorePts = polylinePoints(failedRestoreCounts, maxVal, w, h, pad);
  const yTicks = Array.from(new Set([0, Math.ceil(maxVal / 2), maxVal])).sort((a, b) => a - b);
  const gridYs = yTicks.map((yv) => {
    const yy = pad.t + ih * (1 - yv / maxVal);
    return yy;
  });

  const summaryParts: string[] = [];
  if (showB) {
    summaryParts.push(`${t('Backups')}: ${sumHistogramCounts(backupCounts)}`);
  }
  if (showR) {
    summaryParts.push(`${t('Restores')}: ${sumHistogramCounts(restoreCounts)}`);
  }
  if (showFB) {
    summaryParts.push(`${t('Failed backups')}: ${sumHistogramCounts(failedBackupCounts)}`);
  }
  if (showFR) {
    summaryParts.push(`${t('Failed restores')}: ${sumHistogramCounts(failedRestoreCounts)}`);
  }
  const summary = [...summaryParts, t('in window')].join(', ');

  return (
    <div className="oadp-console-plugin__line-chart-wrap">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="oadp-console-plugin__line-chart-svg"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={summaryParts.length > 0 ? summary : `${t('Show series')}. ${t('Select at least one series to display the chart.')}`}
      >
        <defs>
          <linearGradient id="oadp-chart-grid-fade" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--pf-v5-global--BorderColor--100)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--pf-v5-global--BorderColor--100)" stopOpacity={0.08} />
          </linearGradient>
        </defs>
        <line
          x1={pad.l}
          y1={pad.t + ih}
          x2={pad.l + iw}
          y2={pad.t + ih}
          stroke="var(--pf-v5-global--BorderColor--200)"
          strokeWidth={1}
        />
        {gridYs.map((yy, i) => (
          <line
            key={`g-${i}`}
            x1={pad.l}
            y1={yy}
            x2={pad.l + iw}
            y2={yy}
            stroke="url(#oadp-chart-grid-fade)"
            strokeWidth={1}
          />
        ))}
        {showB ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_BACKUP}
            strokeWidth={2.75}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={backupPts}
          />
        ) : null}
        {showR ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_RESTORE}
            strokeWidth={2.75}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={restorePts}
          />
        ) : null}
        {showFB ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_FAILED_BACKUP}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="6 4"
            points={failedBackupPts}
          />
        ) : null}
        {showFR ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_FAILED_RESTORE}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="4 3"
            points={failedRestorePts}
          />
        ) : null}
        {yTicks.map((yv, i) => {
          const yy = pad.t + ih * (1 - yv / maxVal);
          return (
            <text key={`yt-${i}`} x={pad.l - 8} y={yy + 4} textAnchor="end" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
              {yv}
            </text>
          );
        })}
        <text x={pad.l} y={h - 12} className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {formatTimelineTick(windowStart)}
        </text>
        <text x={pad.l + iw / 2} y={h - 12} textAnchor="middle" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {formatTimelineTick(windowStart + (windowEnd - windowStart) / 2)}
        </text>
        <text x={pad.l + iw} y={h - 12} textAnchor="end" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {t('Now')}
        </text>
      </svg>
      <Flex
        gap={{ default: 'gapMd' }}
        className="oadp-console-plugin__line-chart-legend"
        justifyContent={{ default: 'justifyContentCenter' }}
        flexWrap={{ default: 'wrap' }}
      >
        {showB ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_BACKUP }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Backups')}</span>
          </Flex>
        ) : null}
        {showR ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_RESTORE }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Restores')}</span>
          </Flex>
        ) : null}
        {showFB ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_FAILED_BACKUP }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Failed backups')}</span>
          </Flex>
        ) : null}
        {showFR ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_FAILED_RESTORE }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Failed restores')}</span>
          </Flex>
        ) : null}
      </Flex>
    </div>
  );
};
