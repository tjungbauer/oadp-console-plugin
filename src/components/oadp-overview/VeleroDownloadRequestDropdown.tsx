import * as React from 'react';
import { k8sCreate } from '@openshift-console/dynamic-plugin-sdk';
import { useTranslation } from 'react-i18next';
import { Dropdown, DropdownItem, DropdownList, MenuToggle, type MenuToggleElement } from '@patternfly/react-core';

import { NON_ADMIN_BACKUP_DOWNLOAD_KINDS, NON_ADMIN_RESTORE_DOWNLOAD_KINDS, VELERO_GROUP, VELERO_VERSION } from './constants';
import { k8sClientErrorMessage } from './k8s-client-error';
import { nadrTargetTranslationKey } from './nadr-targets';
import type { NonAdminDownloadTargetKind, VeleroDownloadRequestDropdownProps } from './types';

/** Cluster-operator path: create `velero.io/v1` DownloadRequest with `spec.target.name` = Velero Backup/Restore name. */
export const VeleroDownloadRequestDropdown: React.FC<VeleroDownloadRequestDropdownProps> = ({
  variant,
  row,
  canCreate,
  model,
  modelLoaded,
  onCreated,
  onError,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [isOpen, setIsOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const ns = row.metadata?.namespace?.trim() || undefined;
  const targetName = row.metadata?.name?.trim() || undefined;
  const kinds = variant === 'backup' ? NON_ADMIN_BACKUP_DOWNLOAD_KINDS : NON_ADMIN_RESTORE_DOWNLOAD_KINDS;

  const disabledReason = !targetName || !ns
    ? t('veleroDrRowIncomplete')
    : !modelLoaded
      ? t('nadrModelLoading')
      : !model
        ? t('veleroDrModelMissing')
        : !canCreate
          ? t('veleroDrNoCreatePermission')
          : undefined;

  const isDisabled = Boolean(disabledReason) || submitting;

  const createRequest = async (kind: NonAdminDownloadTargetKind) => {
    if (!model || !targetName || !ns || !canCreate) {
      return;
    }
    setSubmitting(true);
    setIsOpen(false);
    try {
      await k8sCreate({
        model,
        data: {
          apiVersion: `${VELERO_GROUP}/${VELERO_VERSION}`,
          kind: 'DownloadRequest',
          metadata: {
            generateName: 'download-',
            namespace: ns,
          },
          spec: {
            target: {
              kind,
              name: targetName,
            },
          },
        },
        ns,
      });
      onCreated();
    } catch (e) {
      onError(k8sClientErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dropdown
      isOpen={isOpen}
      onOpenChange={(open) => setIsOpen(open)}
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          size="sm"
          variant="secondary"
          onClick={() => setIsOpen((o) => !o)}
          isExpanded={isOpen}
          isDisabled={isDisabled}
          aria-label={t('nadrRequestDownload')}
          title={isDisabled && disabledReason ? disabledReason : undefined}
        >
          {submitting ? t('nadrCreating') : t('nadrRequestDownload')}
        </MenuToggle>
      )}
    >
      <DropdownList>
        {kinds.map((kind) => (
          <DropdownItem key={kind} onClick={() => void createRequest(kind)}>
            {t(nadrTargetTranslationKey(kind))}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
};
