import * as React from 'react';
import { k8sCreate } from '@openshift-console/dynamic-plugin-sdk';
import { useTranslation } from 'react-i18next';
import { Dropdown, DropdownItem, DropdownList, MenuToggle, type MenuToggleElement } from '@patternfly/react-core';

import { NON_ADMIN_BACKUP_DOWNLOAD_KINDS, NON_ADMIN_RESTORE_DOWNLOAD_KINDS, OADP_GROUP, OADP_VERSION } from './constants';
import { k8sClientErrorMessage } from './k8s-client-error';
import { nadrTargetTranslationKey } from './nadr-targets';
import type { NonAdminDownloadRequestDropdownProps, NonAdminDownloadTargetKind } from './types';

export const NonAdminDownloadRequestDropdown: React.FC<NonAdminDownloadRequestDropdownProps> = ({
  variant,
  row,
  namespace,
  canCreate,
  model,
  modelLoaded,
  onCreated,
  onError,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [isOpen, setIsOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  /**
   * NADR `spec.target.name` must be the **self-service** resource name (`NonAdminBackup` / `NonAdminRestore`
   * `metadata.name`), e.g. `example` — not the Velero `Backup` object name in the OADP namespace
   * (`test-example-<uid>`). The non-admin controller resolves the Velero object from that.
   */
  const targetName = row.metadata?.name?.trim() || undefined;
  const kinds = variant === 'backup' ? NON_ADMIN_BACKUP_DOWNLOAD_KINDS : NON_ADMIN_RESTORE_DOWNLOAD_KINDS;

  const disabledReason = !targetName
    ? t('nadrNoTargetNameHint')
    : !modelLoaded
      ? t('nadrModelLoading')
      : !model
        ? t('nadrModelMissing')
        : !canCreate
          ? t('nadrNoCreatePermission')
          : undefined;

  const isDisabled = Boolean(disabledReason) || submitting;

  const createRequest = async (kind: NonAdminDownloadTargetKind) => {
    if (!model || !targetName || !canCreate) {
      return;
    }
    setSubmitting(true);
    setIsOpen(false);
    try {
      await k8sCreate({
        model,
        data: {
          apiVersion: `${OADP_GROUP}/${OADP_VERSION}`,
          kind: 'NonAdminDownloadRequest',
          metadata: {
            generateName: 'download-',
            namespace,
          },
          spec: {
            target: {
              kind,
              name: targetName,
            },
          },
        },
        ns: namespace,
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
