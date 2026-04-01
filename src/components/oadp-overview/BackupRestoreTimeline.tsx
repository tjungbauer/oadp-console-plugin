import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Checkbox, Flex, FormGroup, FormSelect, FormSelectOption, Spinner, Title } from '@patternfly/react-core';

import { TIMELINE_MS, TIMELINE_RANGE_ORDER, TIMELINE_SERIES_DEFAULT } from './constants';
import type { BackupRestoreTimelineProps, TimelineRangeId, TimelineSeriesVisibility, VeleroStatusObject } from './types';

import { ActivityLineChart } from './ActivityLineChart';
import { outcomeBucket } from './outcomes';
import { buildHistogram, timelineHistogramBuckets } from './timeline-data';

export const BackupRestoreTimeline: React.FC<BackupRestoreTimelineProps> = ({
  backups,
  restores,
  loading,
  rangeId,
  onRangeChange,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [seriesVisibility, setSeriesVisibility] = React.useState<TimelineSeriesVisibility>(TIMELINE_SERIES_DEFAULT);

  const { windowStart, windowEnd, backupCounts, restoreCounts, failedBackupCounts, failedRestoreCounts } =
    React.useMemo(() => {
      const windowMs = TIMELINE_MS[rangeId];
      const end = Date.now();
      const start = end - windowMs;
      const nb = timelineHistogramBuckets(rangeId);
      const failPred = (it: VeleroStatusObject) => outcomeBucket(it.status?.phase) === 'fail';
      return {
        windowStart: start,
        windowEnd: end,
        backupCounts: buildHistogram(backups, start, end, nb),
        restoreCounts: buildHistogram(restores, start, end, nb),
        failedBackupCounts: buildHistogram(backups, start, end, nb, failPred),
        failedRestoreCounts: buildHistogram(restores, start, end, nb, failPred),
      };
    }, [backups, restores, rangeId]);

  const eventsInWindow =
    backupCounts.reduce((a, b) => a + b, 0) + restoreCounts.reduce((a, b) => a + b, 0);

  const anySeriesSelected =
    seriesVisibility.backup ||
    seriesVisibility.restore ||
    seriesVisibility.failedBackup ||
    seriesVisibility.failedRestore;

  const setSeries = React.useCallback(
    (key: keyof TimelineSeriesVisibility, checked: boolean) => {
      setSeriesVisibility((prev) => ({ ...prev, [key]: checked }));
    },
    [],
  );

  return (
    <div className="oadp-console-plugin__timeline-wrap oadp-console-plugin__chart-card">
      <div className="oadp-console-plugin__chart-card__header oadp-console-plugin__timeline-header">
        <div className="oadp-console-plugin__timeline-heading">
          <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
            {t('Backup and restore timeline')}
          </Title>
          <p className="oadp-console-plugin__timeline-subtitle">{t('Events per interval')}</p>
          <div className="oadp-console-plugin__timeline-series-filters" role="group" aria-label={t('Show series')}>
            <Flex flexWrap={{ default: 'wrap' }} gap={{ default: 'gapMd' }} alignItems={{ default: 'alignItemsCenter' }}>
              <span className="oadp-console-plugin__timeline-series-label">{t('Show series')}</span>
              <Checkbox
                id="oadp-tl-series-backup"
                label={t('Backups')}
                isChecked={seriesVisibility.backup}
                onChange={(_e, checked) => setSeries('backup', checked)}
              />
              <Checkbox
                id="oadp-tl-series-restore"
                label={t('Restores')}
                isChecked={seriesVisibility.restore}
                onChange={(_e, checked) => setSeries('restore', checked)}
              />
              <Checkbox
                id="oadp-tl-series-failed-backup"
                label={t('Failed backups')}
                isChecked={seriesVisibility.failedBackup}
                onChange={(_e, checked) => setSeries('failedBackup', checked)}
              />
              <Checkbox
                id="oadp-tl-series-failed-restore"
                label={t('Failed restores')}
                isChecked={seriesVisibility.failedRestore}
                onChange={(_e, checked) => setSeries('failedRestore', checked)}
              />
            </Flex>
          </div>
        </div>
        <FormGroup label={t('Time range')} fieldId="oadp-timeline-range" className="oadp-console-plugin__timeline-range-group">
          <FormSelect
            id="oadp-timeline-range"
            value={rangeId}
            onChange={(_, v) => onRangeChange(v as TimelineRangeId)}
            aria-label={t('Time range')}
          >
            {TIMELINE_RANGE_ORDER.map((id) => (
              <FormSelectOption key={id} value={id} label={t(id)} />
            ))}
          </FormSelect>
        </FormGroup>
      </div>
      <div className="oadp-console-plugin__chart-card__body">
        {loading ? (
          <Spinner size="md" />
        ) : (
          <>
            <ActivityLineChart
              backupCounts={backupCounts}
              restoreCounts={restoreCounts}
              failedBackupCounts={failedBackupCounts}
              failedRestoreCounts={failedRestoreCounts}
              windowStart={windowStart}
              windowEnd={windowEnd}
              seriesVisibility={seriesVisibility}
            />
            {eventsInWindow === 0 ? (
              <Alert variant="info" isInline title={t('No backups or restores in this time range.')} className="pf-v5-u-mt-md" />
            ) : null}
            {eventsInWindow > 0 && !anySeriesSelected ? (
              <Alert variant="warning" isInline title={t('Select at least one series to display the chart.')} className="pf-v5-u-mt-md" />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};
