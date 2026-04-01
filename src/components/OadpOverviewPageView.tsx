import * as React from 'react';
import {
  DocumentTitle,
  ListPageCreate,
  ListPageHeader,
  ResourceLink,
} from '@openshift-console/dynamic-plugin-sdk';
import {
  Alert,
  AlertActionCloseButton,
  Card,
  CardBody,
  ExpandableSection,
  PageSection,
  Spinner,
  Tabs,
  Tab,
  TabTitleText,
  Title,
} from '@patternfly/react-core';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';

import {
  backupGvk,
  restoreGvk,
  scheduleGvk,
  bslGvk,
  vslGvk,
  downloadRequestGvk,
  nonAdminBackupGvk,
  nonAdminRestoreGvk,
  nonAdminBslGvk,
  nonAdminDownloadRequestGvk,
  OADP_ANN_BACKUP_ORIGIN_NS,
  OADP_ANN_RESTORE_ORIGIN_NS,
  OADP_ANN_SCHEDULE_ORIGIN_NS,
  OADP_ANN_BSL_ORIGIN_NS,
  OADP_ANN_VSL_ORIGIN_NS,
  OADP_ANN_ORIGIN_NS_FALLBACK,
  DEFAULT_LIST_SORT,
  RequestPhaseLabel,
  CreatedTimestamp,
  UrlExpiresAtStatic,
  DownloadUrlCell,
  PhaseLabel,
  PhaseDonut,
  firstAnnotation,
  nadrTargetKindLabel,
  NonAdminDownloadRequestDropdown,
  VeleroDownloadRequestDropdown,
  VeleroListToolbar,
  BackupRestoreTimeline,
  type OadpTabKey,
} from './oadp-overview';
import { useOadpOverviewPageModel } from './oadp-overview/page/useOadpOverviewPageModel';

export const OadpOverviewPageView: React.FC = () => {
  const m = useOadpOverviewPageModel();

  const tabErrorsSection = m.veleroLoadError ? (
    <PageSection>
      <Alert variant="warning" title={m.t('Could not load Velero resources. Is OADP installed?')} isInline>
        {String(m.veleroLoadError)}
      </Alert>
    </PageSection>
  ) : null;

  const veleroKpiRow = m.hasAnyVeleroKpiTile ? (
    <div className="oadp-console-plugin__summary">
      {m.showVeleroBackupsUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => {
            m.setBackupOutcomeFilter(null);
            m.pushOadpTab('backups');
          }}
          aria-label={`${m.t('Total backups')}: ${m.t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {m.t('Total backups')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {m.loading ? <Spinner size="sm" /> : m.backups.length}
            </Title>
            {!m.loading && m.failedBackups > 0 ? (
              <span className="oadp-console-plugin__kpi-meta">
                {m.failedBackups} {m.t('Failed').toLowerCase()} / {m.t('Other').toLowerCase()}
              </span>
            ) : null}
          </CardBody>
        </Card>
      ) : null}
      {m.showVeleroRestoresUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => {
            m.setRestoreOutcomeFilter(null);
            m.pushOadpTab('restores');
          }}
          aria-label={`${m.t('Total restores')}: ${m.t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {m.t('Total restores')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {m.loading ? <Spinner size="sm" /> : m.restores.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {m.showVeleroSchedulesUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => m.pushOadpTab('schedules')}
          aria-label={`${m.t('Active schedules')}: ${m.t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {m.t('Active schedules')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {m.loading ? <Spinner size="sm" /> : m.schedules.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {m.showVeleroBslUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => m.pushOadpTab('bsl')}
          aria-label={`${m.t('BackupStorageLocations')}: ${m.t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {m.t('BackupStorageLocations')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {m.loading ? <Spinner size="sm" /> : m.bslList.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {m.showVeleroVslUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => m.pushOadpTab('vsl')}
          aria-label={`${m.t('Volume snapshot locations')}: ${m.t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {m.t('Volume snapshot locations')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {m.loading ? <Spinner size="sm" /> : m.vslList.length}
            </Title>
          </CardBody>
        </Card>
        ) : null}
    </div>
  ) : null;

  const veleroChartsBlock =
    m.showVeleroBackupsUi || m.showVeleroRestoresUi ? (
      <div className="oadp-console-plugin__charts">
        <div className="oadp-console-plugin__chart-card">
          <div className="oadp-console-plugin__chart-card__header">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
              {m.t('Outcome distribution')}
            </Title>
          </div>
          <div className="oadp-console-plugin__chart-card__body">
            <div className="oadp-console-plugin__charts-row">
              {m.showVeleroBackupsUi ? (
                <PhaseDonut
                  title={m.t('Backup outcomes')}
                  counts={m.backupOutcomes}
                  loading={m.loading}
                  selectedBucket={null}
                  onOutcomeSelect={m.selectBackupOutcome}
                />
              ) : null}
              {m.showVeleroRestoresUi ? (
                <PhaseDonut
                  title={m.t('Restore outcomes')}
                  counts={m.restoreOutcomes}
                  loading={m.loading}
                  selectedBucket={null}
                  onOutcomeSelect={m.selectRestoreOutcome}
                />
              ) : null}
            </div>
          </div>
        </div>
        <BackupRestoreTimeline
          backups={m.backups}
          restores={m.restores}
          loading={m.loading}
          rangeId={m.timelineRangeId}
          onRangeChange={m.setTimelineRangeId}
        />
      </div>
    ) : null;

  const selfServiceKpiRow =
    !m.allProjectsSelected && m.anyNonAdminListUi ? (
      <div className="oadp-console-plugin__summary pf-v5-u-mb-md">
        {m.canListNonAdminBackupUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => m.pushOadpTab('nonadmin-backups')}
            aria-label={`${m.t('selfServiceBackupsTab')}: ${m.t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {m.t('selfServiceBackupsTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {m.selfServiceOverviewLoading ? <Spinner size="sm" /> : m.nabList.length}
              </Title>
              {!m.selfServiceOverviewLoading && m.failedNabVelero > 0 ? (
                <span className="oadp-console-plugin__kpi-meta">
                  {m.failedNabVelero} {m.t('Failed').toLowerCase()} ({m.t('selfServiceVeleroPhase')})
                </span>
              ) : null}
            </CardBody>
          </Card>
        ) : null}
        {m.canListNonAdminRestoreUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => m.pushOadpTab('nonadmin-restores')}
            aria-label={`${m.t('selfServiceRestoresTab')}: ${m.t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {m.t('selfServiceRestoresTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {m.selfServiceOverviewLoading ? <Spinner size="sm" /> : m.narList.length}
              </Title>
              {!m.selfServiceOverviewLoading && m.failedNarVelero > 0 ? (
                <span className="oadp-console-plugin__kpi-meta">
                  {m.failedNarVelero} {m.t('Failed').toLowerCase()} ({m.t('selfServiceVeleroPhase')})
                </span>
              ) : null}
            </CardBody>
          </Card>
        ) : null}
        {m.canListNonAdminBslUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => m.pushOadpTab('nonadmin-bsl')}
            aria-label={`${m.t('selfServiceBslTab')}: ${m.t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {m.t('selfServiceBslTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {m.selfServiceOverviewLoading ? <Spinner size="sm" /> : m.nabslList.length}
              </Title>
            </CardBody>
          </Card>
        ) : null}
      </div>
    ) : null;

  const selfServiceOutcomeCharts =
    !m.allProjectsSelected &&
    m.anyNonAdminListUi &&
    m.nabLoaded &&
    m.narLoaded &&
    !m.nabLoadError &&
    !m.narLoadError &&
    (m.nabList.length > 0 || m.narList.length > 0) ? (
      <div className="oadp-console-plugin__charts pf-v5-u-mb-lg">
        <div className="oadp-console-plugin__chart-card">
          <div className="oadp-console-plugin__chart-card__header">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
              {m.t('overviewSelfServiceOutcomeTitle')}
            </Title>
          </div>
          <div className="oadp-console-plugin__chart-card__body">
            <div className="oadp-console-plugin__charts-row">
              {m.canListNonAdminBackupUi && m.nabList.length > 0 ? (
                <PhaseDonut
                  title={m.t('overviewSelfServiceBackupOutcomes')}
                  counts={m.nabOutcomeCounts}
                  loading={m.selfServiceOverviewLoading}
                  selectedBucket={null}
                  onOutcomeSelect={m.selectSelfServiceBackupOutcome}
                />
              ) : null}
              {m.canListNonAdminRestoreUi && m.narList.length > 0 ? (
                <PhaseDonut
                  title={m.t('overviewSelfServiceRestoreOutcomes')}
                  counts={m.narOutcomeCounts}
                  loading={m.selfServiceOverviewLoading}
                  selectedBucket={null}
                  onOutcomeSelect={m.selectSelfServiceRestoreOutcome}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    ) : null;

  const veleroOverviewCollapsible =
    m.preferSelfServiceFirstOverview &&
    (m.showVeleroBackupsUi ||
      m.showVeleroRestoresUi ||
      m.showVeleroSchedulesUi ||
      m.showVeleroBslUi ||
      m.showVeleroVslUi ||
      m.showVeleroDownloadRequestsUi) ? (
      <ExpandableSection
        toggleText={m.t('overviewVeleroDirectToggle')}
        className="oadp-console-plugin__velero-direct-expandable pf-v5-u-mb-lg"
        isExpanded={m.effectiveVeleroOverviewExpanded}
        onToggle={(_e, expanded) => m.setVeleroOverviewExpanded(expanded)}
      >
        <p className="pf-v5-u-color-200 pf-v5-u-font-size-sm pf-v5-u-mb-md">{m.t('overviewVeleroDirectHint')}</p>
        {veleroKpiRow}
        {veleroChartsBlock}
      </ExpandableSection>
    ) : (
      <>
        {veleroKpiRow}
        {veleroChartsBlock}
      </>
    );

  /**
   * Overview self-service KPIs / donuts: project users only. Cluster operators (`create namespaces`) see Velero
   * overview + tabs; NonAdmin* lists remain on self-service tabs, not duplicated on Overview.
   */
  const showNonAdminOverviewSelfServiceSummary =
    !m.showVeleroOperatorUi && !m.allProjectsSelected && m.anyNonAdminListUi;

  const nonAdminSelfServiceOverviewSummary = showNonAdminOverviewSelfServiceSummary ? (
    <>
      <Title headingLevel="h3" className="oadp-console-plugin__overview-self-service-section-heading">
        {m.t('overviewSelfServiceSectionHeading')}
      </Title>
      {selfServiceKpiRow}
      {selfServiceOutcomeCharts}
    </>
  ) : null;

  const overviewSection = (
    <PageSection>
      <div className="oadp-console-plugin__overview-m.rbac-alerts">
        {!m.rbac.accessLoading && !m.anyVeleroTabVisibleUi && !m.anyNonAdminListUi && m.allProjectsSelected ? (
          <Alert variant="info" isInline title={m.t('rbacSelectProjectForListsTitle')} className="oadp-console-plugin__rbac-hint">
            {m.t('rbacSelectProjectForListsBody')}
          </Alert>
        ) : null}
        {!m.rbac.accessLoading && !m.rbac.canCreateNamespacesCluster && m.anyVeleroListUi ? (
          <Alert variant="info" isInline title={m.t('rbacVeleroAdminRequiresNsCreateTitle')} className="oadp-console-plugin__rbac-hint">
            {m.t('rbacVeleroAdminRequiresNsCreateBody')}
          </Alert>
        ) : null}
        {!m.rbac.accessLoading &&
        !m.anyVeleroTabVisibleUi &&
        m.anyNonAdminListUi &&
        !m.anyVeleroListUi ? (
          <Alert variant="info" isInline title={m.t('rbacVeleroHiddenTitle')} className="oadp-console-plugin__rbac-hint">
            {m.t('rbacVeleroHiddenBody')}
          </Alert>
        ) : null}
        {!m.rbac.accessLoading &&
        m.rbac.canCreateNamespacesCluster &&
        !m.allProjectsSelected &&
        m.anyVeleroListUi &&
        !m.anyVeleroTabVisibleUi &&
        !m.anyNonAdminListUi ? (
          <Alert variant="info" isInline title={m.t('rbacVeleroReaderTabsHiddenTitle')} className="oadp-console-plugin__rbac-hint">
            {m.t('rbacVeleroReaderTabsHiddenBody')}
          </Alert>
        ) : null}
        {!m.rbac.accessLoading && !m.anyVeleroListUi && !m.anyNonAdminListUi && !m.allProjectsSelected ? (
          <Alert variant="warning" isInline title={m.t('rbacNoListAccessTitle')} className="oadp-console-plugin__rbac-hint">
            {m.t('rbacNoListAccessBody')}
          </Alert>
        ) : null}
      </div>
      {m.preferSelfServiceFirstOverview ? (
        <>{veleroOverviewCollapsible}</>
      ) : (
        <>
          {veleroOverviewCollapsible}
          {nonAdminSelfServiceOverviewSummary}
        </>
      )}
    </PageSection>
  );

  const backupTable = (
    <>
      <VeleroListToolbar
        uniqueId="backups"
        nameQuery={m.backupNameQuery}
        onNameQueryChange={m.setBackupNameQuery}
        showOutcomeFilter
        outcomeFilter={m.backupOutcomeFilter}
        onOutcomeFilterChange={m.setBackupOutcomeFilter}
        pagination={{
          itemCount: m.sortedFilteredBackups.length,
          page: m.backupPageSafe,
          perPage: m.backupPerPage,
          onSetPage: (_e, p) => m.setBackupPage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setBackupPerPage(pp);
            m.setBackupPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('Backups')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBackups,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBackups,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBackups,
                }}
              >
                {m.t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBackups,
                }}
              >
                {m.t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBackups,
                }}
              >
                {m.t('Created')}
              </Th>
              {m.showVeleroBackupDownloadActions ? <Th>{m.t('downloadActionsColumn')}</Th> : null}
            </Tr>
          </Thead>
          <Tbody>
            {m.backups.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroBackupTableColSpan}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredBackups.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroBackupTableColSpan}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedBackups.map((b) => (
                <Tr key={`${b.metadata?.namespace}/${b.metadata?.name}`}>
                  <Td dataLabel={m.t('Name')}>
                    <ResourceLink
                      name={b.metadata.name}
                      namespace={b.metadata.namespace}
                      groupVersionKind={backupGvk}
                    />
                  </Td>
                  <Td dataLabel={m.t('Namespace')}>{b.metadata.namespace}</Td>
                  <Td dataLabel={m.t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(b.metadata.annotations, OADP_ANN_BACKUP_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={m.t('Status')}>
                    <PhaseLabel phase={b.status?.phase} />
                  </Td>
                  <Td dataLabel={m.t('Created')}>
                    <CreatedTimestamp timestamp={b.metadata.creationTimestamp} />
                  </Td>
                  {m.showVeleroBackupDownloadActions ? (
                    <Td dataLabel={m.t('downloadActionsColumn')}>
                      <VeleroDownloadRequestDropdown
                        variant="backup"
                        row={b}
                        canCreate={m.rbac.canCreateVeleroDownloadRequest}
                        model={m.veleroDrModel}
                        modelLoaded={m.veleroDrModelReady}
                        onCreated={m.onVeleroDrCreated}
                        onError={m.onVeleroDrCreateError}
                      />
                    </Td>
                  ) : null}
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const restoreTable = (
    <>
      <VeleroListToolbar
        uniqueId="restores"
        nameQuery={m.restoreNameQuery}
        onNameQueryChange={m.setRestoreNameQuery}
        showOutcomeFilter
        outcomeFilter={m.restoreOutcomeFilter}
        onOutcomeFilterChange={m.setRestoreOutcomeFilter}
        pagination={{
          itemCount: m.sortedFilteredRestores.length,
          page: m.restorePageSafe,
          perPage: m.restorePerPage,
          onSetPage: (_e, p) => m.setRestorePage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setRestorePerPage(pp);
            m.setRestorePage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('Restores')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortRestores,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortRestores,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortRestores,
                }}
              >
                {m.t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortRestores,
                }}
              >
                {m.t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortRestores,
                }}
              >
                {m.t('Created')}
              </Th>
              {m.showVeleroRestoreDownloadActions ? <Th>{m.t('downloadActionsColumn')}</Th> : null}
            </Tr>
          </Thead>
          <Tbody>
            {m.restores.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroRestoreTableColSpan}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredRestores.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroRestoreTableColSpan}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedRestores.map((r) => (
                <Tr key={`${r.metadata?.namespace}/${r.metadata?.name}`}>
                  <Td dataLabel={m.t('Name')}>
                    <ResourceLink
                      name={r.metadata.name}
                      namespace={r.metadata.namespace}
                      groupVersionKind={restoreGvk}
                    />
                  </Td>
                  <Td dataLabel={m.t('Namespace')}>{r.metadata.namespace}</Td>
                  <Td dataLabel={m.t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(r.metadata.annotations, OADP_ANN_RESTORE_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={m.t('Status')}>
                    <PhaseLabel phase={r.status?.phase} />
                  </Td>
                  <Td dataLabel={m.t('Created')}>
                    <CreatedTimestamp timestamp={r.metadata.creationTimestamp} />
                  </Td>
                  {m.showVeleroRestoreDownloadActions ? (
                    <Td dataLabel={m.t('downloadActionsColumn')}>
                      <VeleroDownloadRequestDropdown
                        variant="restore"
                        row={r}
                        canCreate={m.rbac.canCreateVeleroDownloadRequest}
                        model={m.veleroDrModel}
                        modelLoaded={m.veleroDrModelReady}
                        onCreated={m.onVeleroDrCreated}
                        onError={m.onVeleroDrCreateError}
                      />
                    </Td>
                  ) : null}
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const scheduleTable = (
    <>
      <VeleroListToolbar
        uniqueId="schedules"
        nameQuery={m.scheduleNameQuery}
        onNameQueryChange={m.setScheduleNameQuery}
        pagination={{
          itemCount: m.sortedFilteredSchedules.length,
          page: m.schedulePageSafe,
          perPage: m.schedulePerPage,
          onSetPage: (_e, p) => m.setSchedulePage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setSchedulePerPage(pp);
            m.setSchedulePage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('Schedules')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortSchedules,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortSchedules,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortSchedules,
                }}
              >
                {m.t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortSchedules,
                }}
              >
                {m.t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortSchedules,
                }}
              >
                {m.t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {m.schedules.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroListColCount}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredSchedules.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroListColCount}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedSchedules.map((s) => (
                <Tr key={`${s.metadata?.namespace}/${s.metadata?.name}`}>
                  <Td dataLabel={m.t('Name')}>
                    <ResourceLink
                      name={s.metadata.name}
                      namespace={s.metadata.namespace}
                      groupVersionKind={scheduleGvk}
                    />
                  </Td>
                  <Td dataLabel={m.t('Namespace')}>{s.metadata.namespace}</Td>
                  <Td dataLabel={m.t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(s.metadata.annotations, OADP_ANN_SCHEDULE_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={m.t('Phase')}>
                    <PhaseLabel phase={s.status?.phase} />
                  </Td>
                  <Td dataLabel={m.t('Created')}>
                    <CreatedTimestamp timestamp={s.metadata.creationTimestamp} />
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const bslTable = (
    <>
      <VeleroListToolbar
        uniqueId="bsl"
        nameQuery={m.bslNameQuery}
        onNameQueryChange={m.setBslNameQuery}
        pagination={{
          itemCount: m.sortedFilteredBsl.length,
          page: m.bslPageSafe,
          perPage: m.bslPerPage,
          onSetPage: (_e, p) => m.setBslPage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setBslPerPage(pp);
            m.setBslPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('Backup storage locations')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('Storage provider')}
              </Th>
              <Th
                sort={{
                  columnIndex: 5,
                  sortBy: m.listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortBsl,
                }}
              >
                {m.t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {m.bslList.length === 0 ? (
              <Tr>
                <Td colSpan={m.bslListColCount}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredBsl.length === 0 ? (
              <Tr>
                <Td colSpan={m.bslListColCount}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedBsl.map((loc) => {
                const provider = loc.spec?.provider ?? '—';
                return (
                  <Tr key={`${loc.metadata?.namespace}/${loc.metadata?.name}`}>
                    <Td dataLabel={m.t('Name')}>
                      <ResourceLink
                        name={loc.metadata.name}
                        namespace={loc.metadata.namespace}
                        groupVersionKind={bslGvk}
                      />
                    </Td>
                    <Td dataLabel={m.t('Namespace')}>{loc.metadata.namespace}</Td>
                    <Td dataLabel={m.t('oadpSelfServiceOriginNamespace')}>
                      {firstAnnotation(loc.metadata.annotations, OADP_ANN_BSL_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                        '—'}
                    </Td>
                    <Td dataLabel={m.t('Status')}>
                      <PhaseLabel phase={loc.status?.phase} />
                    </Td>
                    <Td dataLabel={m.t('Storage provider')}>{provider}</Td>
                    <Td dataLabel={m.t('Created')}>
                      <CreatedTimestamp timestamp={loc.metadata.creationTimestamp} />
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const vslTable = (
    <>
      <VeleroListToolbar
        uniqueId="vsl"
        nameQuery={m.vslNameQuery}
        onNameQueryChange={m.setVslNameQuery}
        pagination={{
          itemCount: m.sortedFilteredVsl.length,
          page: m.vslPageSafe,
          perPage: m.vslPerPage,
          onSetPage: (_e, p) => m.setVslPage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setVslPerPage(pp);
            m.setVslPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('Volume snapshot locations')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortVsl,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortVsl,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortVsl,
                }}
              >
                {m.t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortVsl,
                }}
              >
                {m.t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortVsl,
                }}
              >
                {m.t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {m.vslList.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroListColCount}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredVsl.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroListColCount}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedVsl.map((v) => (
                <Tr key={`${v.metadata?.namespace}/${v.metadata?.name}`}>
                  <Td dataLabel={m.t('Name')}>
                    <ResourceLink
                      name={v.metadata.name}
                      namespace={v.metadata.namespace}
                      groupVersionKind={vslGvk}
                    />
                  </Td>
                  <Td dataLabel={m.t('Namespace')}>{v.metadata.namespace}</Td>
                  <Td dataLabel={m.t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(v.metadata.annotations, OADP_ANN_VSL_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) || '—'}
                  </Td>
                  <Td dataLabel={m.t('Phase')}>
                    <PhaseLabel phase={v.status?.phase} />
                  </Td>
                  <Td dataLabel={m.t('Created')}>
                    <CreatedTimestamp timestamp={v.metadata.creationTimestamp} />
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const veleroDownloadRequestsTable = (
    <>
      <VeleroListToolbar
        uniqueId="velero-download-requests"
        nameQuery={m.downloadRequestNameQuery}
        onNameQueryChange={m.setDownloadRequestNameQuery}
        pagination={{
          itemCount: m.sortedFilteredDownloadRequests.length,
          page: m.downloadRequestPageSafe,
          perPage: m.downloadRequestPerPage,
          onSetPage: (_e, p) => m.setDownloadRequestPage(p),
          onPerPageSelect: (_e, pp, p) => {
            m.setDownloadRequestPerPage(pp);
            m.setDownloadRequestPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={m.t('veleroDownloadsTab')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('nadrColumnTargetKind')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('veleroDrColumnTargetName')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 5,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('nadrColumnDownloadUrl')}
              </Th>
              <Th
                sort={{
                  columnIndex: 6,
                  sortBy: m.listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: m.onSortDownloadRequests,
                }}
              >
                {m.t('nadrColumnExpires')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {m.downloadRequestsList.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroDownloadRequestTableColCount}>{m.t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : m.filteredDownloadRequests.length === 0 ? (
              <Tr>
                <Td colSpan={m.veleroDownloadRequestTableColCount}>{m.t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              m.pagedDownloadRequests.map((row) => {
                const url = row.status?.downloadURL;
                const exp = row.status?.expiration;
                return (
                  <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                    <Td dataLabel={m.t('Name')}>
                      <ResourceLink
                        name={row.metadata.name}
                        namespace={row.metadata.namespace}
                        groupVersionKind={downloadRequestGvk}
                      />
                    </Td>
                    <Td dataLabel={m.t('Namespace')}>{row.metadata.namespace}</Td>
                    <Td dataLabel={m.t('nadrColumnTargetKind')}>{nadrTargetKindLabel(row.spec?.target?.kind, m.t)}</Td>
                    <Td dataLabel={m.t('veleroDrColumnTargetName')}>{row.spec?.target?.name ?? '—'}</Td>
                    <Td dataLabel={m.t('Phase')}>
                      <PhaseLabel phase={row.status?.phase} />
                    </Td>
                    <Td dataLabel={m.t('nadrColumnDownloadUrl')} className="oadp-console-plugin__download-url-cell">
                      {url ? (
                        <DownloadUrlCell
                          url={url}
                          expirationIso={exp}
                          rowId={`vdr-${row.metadata.namespace}/${row.metadata.name}`}
                        />
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td dataLabel={m.t('nadrColumnExpires')} modifier="nowrap">
                      {exp ? <UrlExpiresAtStatic iso={exp} /> : '—'}
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const nonAdminBackupTable = (
    <>
      {!m.nabLoaded ? (
        <Spinner size="md" />
      ) : m.nabLoadError ? (
        <Alert variant="warning" isInline title={m.t('selfServiceWatchErrorTitle')}>
          {String(m.nabLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-backups"
            nameQuery={m.nabNameQuery}
            onNameQueryChange={m.setNabNameQuery}
            pagination={{
              itemCount: m.sortedFilteredNab.length,
              page: m.nabPageSafe,
              perPage: m.nabPerPage,
              onSetPage: (_e, p) => m.setNabPage(p),
              onPerPageSelect: (_e, pp, p) => {
                m.setNabPerPage(pp);
                m.setNabPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={m.t('selfServiceBackupsTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: m.listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNab,
                    }}
                  >
                    {m.t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: m.listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNab,
                    }}
                  >
                    {m.t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: m.listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNab,
                    }}
                  >
                    {m.t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: m.listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNab,
                    }}
                  >
                    {m.t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: m.listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNab,
                    }}
                  >
                    {m.t('Created')}
                  </Th>
                  {m.showSelfServiceDownloadActions ? <Th>{m.t('downloadActionsColumn')}</Th> : null}
                </Tr>
              </Thead>
              <Tbody>
                {m.nabList.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBackupRestoreColSpan}>{m.t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : m.filteredNab.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBackupRestoreColSpan}>{m.t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  m.pagedNab.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={m.t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminBackupGvk}
                        />
                      </Td>
                      <Td dataLabel={m.t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={m.t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroBackup?.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('Created')}>
                        <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                      </Td>
                      {m.showSelfServiceDownloadActions ? (
                        <Td dataLabel={m.t('downloadActionsColumn')}>
                          <NonAdminDownloadRequestDropdown
                            variant="backup"
                            row={row}
                            namespace={row.metadata.namespace}
                            canCreate={m.rbac.canCreateNonAdminDownloadRequest}
                            model={m.nadrModel}
                            modelLoaded={m.nadrModelReady}
                            onCreated={m.onNadrCreated}
                            onError={m.onNadrCreateError}
                          />
                        </Td>
                      ) : null}
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminRestoreTable = (
    <>
      {!m.narLoaded ? (
        <Spinner size="md" />
      ) : m.narLoadError ? (
        <Alert variant="warning" isInline title={m.t('selfServiceWatchErrorTitle')}>
          {String(m.narLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-restores"
            nameQuery={m.narNameQuery}
            onNameQueryChange={m.setNarNameQuery}
            pagination={{
              itemCount: m.sortedFilteredNar.length,
              page: m.narPageSafe,
              perPage: m.narPerPage,
              onSetPage: (_e, p) => m.setNarPage(p),
              onPerPageSelect: (_e, pp, p) => {
                m.setNarPerPage(pp);
                m.setNarPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={m.t('selfServiceRestoresTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: m.listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNar,
                    }}
                  >
                    {m.t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: m.listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNar,
                    }}
                  >
                    {m.t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: m.listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNar,
                    }}
                  >
                    {m.t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: m.listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNar,
                    }}
                  >
                    {m.t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: m.listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNar,
                    }}
                  >
                    {m.t('Created')}
                  </Th>
                  {m.showSelfServiceDownloadActions ? <Th>{m.t('downloadActionsColumn')}</Th> : null}
                </Tr>
              </Thead>
              <Tbody>
                {m.narList.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBackupRestoreColSpan}>{m.t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : m.filteredNar.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBackupRestoreColSpan}>{m.t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  m.pagedNar.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={m.t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminRestoreGvk}
                        />
                      </Td>
                      <Td dataLabel={m.t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={m.t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroRestore?.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('Created')}>
                        <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                      </Td>
                      {m.showSelfServiceDownloadActions ? (
                        <Td dataLabel={m.t('downloadActionsColumn')}>
                          <NonAdminDownloadRequestDropdown
                            variant="restore"
                            row={row}
                            namespace={row.metadata.namespace}
                            canCreate={m.rbac.canCreateNonAdminDownloadRequest}
                            model={m.nadrModel}
                            modelLoaded={m.nadrModelReady}
                            onCreated={m.onNadrCreated}
                            onError={m.onNadrCreateError}
                          />
                        </Td>
                      ) : null}
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminBslTable = (
    <>
      {!m.nabslLoaded ? (
        <Spinner size="md" />
      ) : m.nabslLoadError ? (
        <Alert variant="warning" isInline title={m.t('selfServiceWatchErrorTitle')}>
          {String(m.nabslLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-bsl"
            nameQuery={m.nabslNameQuery}
            onNameQueryChange={m.setNabslNameQuery}
            pagination={{
              itemCount: m.sortedFilteredNabsl.length,
              page: m.nabslPageSafe,
              perPage: m.nabslPerPage,
              onSetPage: (_e, p) => m.setNabslPage(p),
              onPerPageSelect: (_e, pp, p) => {
                m.setNabslPerPage(pp);
                m.setNabslPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={m.t('selfServiceBslTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: m.listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNabsl,
                    }}
                  >
                    {m.t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: m.listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNabsl,
                    }}
                  >
                    {m.t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: m.listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNabsl,
                    }}
                  >
                    {m.t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: m.listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNabsl,
                    }}
                  >
                    {m.t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: m.listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNabsl,
                    }}
                  >
                    {m.t('Created')}
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {m.nabslList.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBslRowColSpan}>{m.t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : m.filteredNabsl.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminBslRowColSpan}>{m.t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  m.pagedNabsl.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={m.t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminBslGvk}
                        />
                      </Td>
                      <Td dataLabel={m.t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={m.t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroBackupStorageLocation?.status?.phase} />
                      </Td>
                      <Td dataLabel={m.t('Created')}>
                      <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                    </Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminDownloadRequestsTable = (
    <>
      {!m.nadrLoaded ? (
        <Spinner size="md" />
      ) : m.nadrLoadError ? (
        <Alert variant="warning" isInline title={m.t('selfServiceWatchErrorTitle')}>
          {String(m.nadrLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-downloads"
            nameQuery={m.nadrNameQuery}
            onNameQueryChange={m.setNadrNameQuery}
            pagination={{
              itemCount: m.sortedFilteredNadr.length,
              page: m.nadrPageSafe,
              perPage: m.nadrPerPage,
              onSetPage: (_e, p) => m.setNadrPage(p),
              onPerPageSelect: (_e, pp, p) => {
                m.setNadrPerPage(pp);
                m.setNadrPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={m.t('selfServiceDownloadsTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('nadrColumnTargetKind')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('nadrColumnTargetResource')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('nadrColumnVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 5,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('nadrColumnDownloadUrl')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 6,
                      sortBy: m.listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: m.onSortNadr,
                    }}
                  >
                    {m.t('nadrColumnExpires')}
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {m.nadrList.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminDownloadRequestColCount}>{m.t('nadrNoRequests')}</Td>
                  </Tr>
                ) : m.filteredNadr.length === 0 ? (
                  <Tr>
                    <Td colSpan={m.nonAdminDownloadRequestColCount}>{m.t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  m.pagedNadr.map((row) => {
                    const url = row.status?.velero?.status?.downloadURL;
                    const exp = row.status?.velero?.status?.expiration;
                    return (
                      <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                        <Td dataLabel={m.t('Name')}>
                          <ResourceLink
                            name={row.metadata.name}
                            namespace={row.metadata.namespace}
                            groupVersionKind={nonAdminDownloadRequestGvk}
                          />
                        </Td>
                        <Td dataLabel={m.t('nadrColumnTargetKind')}>
                          {nadrTargetKindLabel(row.spec?.target?.kind, m.t)}
                        </Td>
                        <Td dataLabel={m.t('nadrColumnTargetResource')}>{row.spec?.target?.name ?? '—'}</Td>
                        <Td dataLabel={m.t('selfServiceRequestPhase')}>
                          <RequestPhaseLabel phase={row.status?.phase} />
                        </Td>
                        <Td dataLabel={m.t('nadrColumnVeleroPhase')}>
                          {row.status?.velero?.status?.phase ?? '—'}
                        </Td>
                        <Td dataLabel={m.t('nadrColumnDownloadUrl')} className="oadp-console-plugin__download-url-cell">
                          {url ? (
                            <DownloadUrlCell
                              url={url}
                              expirationIso={exp}
                              rowId={`nadr-${row.metadata.namespace}/${row.metadata.name}`}
                            />
                          ) : (
                            '—'
                          )}
                        </Td>
                        <Td dataLabel={m.t('nadrColumnExpires')} modifier="nowrap">
                          {exp ? <UrlExpiresAtStatic iso={exp} /> : '—'}
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  /** Single primary create control in `ListPageHeader` (next to the favourite star), matching the active tab. */
  const tabHeaderCreate = React.useMemo(() => {
    if (m.rbac.accessLoading) {
      return null;
    }
    switch (m.activeTab) {
      case 'overview':
        return null;
      case 'backups':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroBackup ? (
          <ListPageCreate groupVersionKind={backupGvk}>{m.t('Create Backup')}</ListPageCreate>
        ) : null;
      case 'restores':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroRestore ? (
          <ListPageCreate groupVersionKind={restoreGvk}>{m.t('Create Restore')}</ListPageCreate>
        ) : null;
      case 'schedules':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroSchedule ? (
          <ListPageCreate groupVersionKind={scheduleGvk}>{m.t('Create Schedule')}</ListPageCreate>
        ) : null;
      case 'bsl':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroBsl ? (
          <ListPageCreate groupVersionKind={bslGvk}>{m.t('Create backup storage location')}</ListPageCreate>
        ) : null;
      case 'vsl':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroVsl ? (
          <ListPageCreate groupVersionKind={vslGvk}>{m.t('Create volume snapshot location')}</ListPageCreate>
        ) : null;
      case 'download-requests':
        return m.showVeleroOperatorUi && m.rbac.canCreateVeleroDownloadRequest ? (
          <ListPageCreate groupVersionKind={downloadRequestGvk}>{m.t('Create Velero download request')}</ListPageCreate>
        ) : null;
      case 'nonadmin-backups':
        return m.rbac.canCreateNonAdminBackup ? (
          <ListPageCreate groupVersionKind={nonAdminBackupGvk}>{m.t('Create self-service backup')}</ListPageCreate>
        ) : null;
      case 'nonadmin-restores':
        return m.rbac.canCreateNonAdminRestore ? (
          <ListPageCreate groupVersionKind={nonAdminRestoreGvk}>{m.t('Create self-service restore')}</ListPageCreate>
        ) : null;
      case 'nonadmin-downloads':
        return null;
      case 'nonadmin-bsl':
        return m.rbac.canCreateNonAdminBsl ? (
          <ListPageCreate groupVersionKind={nonAdminBslGvk}>{m.t('Create self-service storage location')}</ListPageCreate>
        ) : null;
      default:
        return null;
    }
  }, [
    m.rbac.accessLoading,
    m.showVeleroOperatorUi,
    m.activeTab,
    m.rbac.canCreateVeleroBackup,
    m.rbac.canCreateVeleroRestore,
    m.rbac.canCreateVeleroSchedule,
    m.rbac.canCreateVeleroBsl,
    m.rbac.canCreateVeleroVsl,
    m.rbac.canCreateVeleroDownloadRequest,
    m.rbac.canCreateNonAdminBackup,
    m.rbac.canCreateNonAdminRestore,
    m.rbac.canCreateNonAdminBsl,
    m.t,
  ]);

  return (
    <>
      <DocumentTitle>{m.t('Backup / Restore')}</DocumentTitle>
      <ListPageHeader title={m.t('Backup / Restore')}>{tabHeaderCreate}</ListPageHeader>
      {tabErrorsSection}
      {m.nadrFeedback ? (
        <PageSection>
          <Alert
            variant={m.nadrFeedback.variant}
            isInline
            title={m.nadrFeedback.title}
            actionClose={<AlertActionCloseButton onClose={() => m.setNadrFeedback(null)} />}
          />
        </PageSection>
      ) : null}
      <PageSection className="oadp-console-plugin__page">
        <Tabs activeKey={m.activeTab} onSelect={(_, k) => m.pushOadpTab(String(k) as OadpTabKey)}>
          <Tab eventKey="overview" title={<TabTitleText>{m.t('Overview')}</TabTitleText>}>
            {overviewSection}
          </Tab>
          {m.showVeleroBackupsUi ? (
            <Tab eventKey="backups" title={<TabTitleText>{m.t('Backups')}</TabTitleText>}>
              <PageSection>{backupTable}</PageSection>
            </Tab>
          ) : null}
          {m.showVeleroRestoresUi ? (
            <Tab eventKey="restores" title={<TabTitleText>{m.t('Restores')}</TabTitleText>}>
              <PageSection>{restoreTable}</PageSection>
            </Tab>
          ) : null}
          {m.showVeleroSchedulesUi ? (
            <Tab eventKey="schedules" title={<TabTitleText>{m.t('Schedules')}</TabTitleText>}>
              <PageSection>{scheduleTable}</PageSection>
            </Tab>
          ) : null}
          {m.showVeleroBslUi ? (
            <Tab eventKey="bsl" title={<TabTitleText>{m.t('Backup storage locations')}</TabTitleText>}>
              <PageSection>{bslTable}</PageSection>
            </Tab>
          ) : null}
          {m.showVeleroVslUi ? (
            <Tab eventKey="vsl" title={<TabTitleText>{m.t('Volume snapshot locations')}</TabTitleText>}>
              <PageSection>{vslTable}</PageSection>
            </Tab>
          ) : null}
          {m.showVeleroDownloadRequestsUi ? (
            <Tab eventKey="download-requests" title={<TabTitleText>{m.t('veleroDownloadsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={m.t('veleroDownloadsTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('veleroDownloadsTabInfoBody')}
                </Alert>
                {veleroDownloadRequestsTable}
              </PageSection>
            </Tab>
          ) : null}
          {m.canListNonAdminBackupUi ? (
            <Tab eventKey="nonadmin-backups" title={<TabTitleText>{m.t('selfServiceBackupsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={m.t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminBackupTable}
              </PageSection>
            </Tab>
          ) : null}
          {m.canListNonAdminRestoreUi ? (
            <Tab eventKey="nonadmin-restores" title={<TabTitleText>{m.t('selfServiceRestoresTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={m.t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminRestoreTable}
              </PageSection>
            </Tab>
          ) : null}
          {m.canListNonAdminDownloadUi ? (
            <Tab eventKey="nonadmin-downloads" title={<TabTitleText>{m.t('selfServiceDownloadsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="warning" isInline title={m.t('nadrRequiresSelfServiceStorageTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('nadrRequiresSelfServiceStorageBody')}
                </Alert>
                <Alert variant="info" isInline title={m.t('nadrTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('nadrTabInfoBody')}
                </Alert>
                {nonAdminDownloadRequestsTable}
              </PageSection>
            </Tab>
          ) : null}
          {m.canListNonAdminBslUi ? (
            <Tab eventKey="nonadmin-bsl" title={<TabTitleText>{m.t('selfServiceBslTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={m.t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {m.t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminBslTable}
              </PageSection>
            </Tab>
          ) : null}
        </Tabs>
      </PageSection>
    </>
  );
};
