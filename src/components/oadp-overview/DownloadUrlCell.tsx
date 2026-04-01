import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ClipboardCopyButton, Popover } from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';

import { DOWNLOAD_URL_DISPLAY_MAX_CHARS } from './constants';
import type { DownloadUrlCellProps } from './types';

import {
  isDownloadUrlExpired,
  truncateDownloadUrlDisplay,
} from './download-url-utils';

export const DownloadUrlCell: React.FC<DownloadUrlCellProps> = ({ url, expirationIso, rowId }) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const copyBtnId = `oadp-dlcp-${rowId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const expired = isDownloadUrlExpired(expirationIso);
  const display = truncateDownloadUrlDisplay(url, DOWNLOAD_URL_DISPLAY_MAX_CHARS);
  const externalIcon = (
    <ExternalLinkAltIcon className="oadp-console-plugin__download-url-external-icon" aria-hidden />
  );

  const copyToClipboard = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <div className="oadp-console-plugin__download-url-cell-inner">
      {expired ? (
        <Popover
          aria-label={t('downloadUrlExpiredPopoverTitle')}
          headerContent={t('downloadUrlExpiredPopoverTitle')}
          bodyContent={t('downloadUrlExpiredPopoverBody')}
          triggerAction="click"
          alertSeverityVariant="warning"
          position="top"
          showClose
        >
          <Button
            type="button"
            variant="link"
            isInline
            icon={externalIcon}
            iconPosition="end"
            className="oadp-console-plugin__download-url-expired-trigger"
            title={t('downloadUrlExpiredTooltip')}
          >
            <span className="oadp-console-plugin__download-url-truncate oadp-console-plugin__download-url-expired-text">
              {display}
            </span>
          </Button>
        </Popover>
      ) : (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="oadp-console-plugin__download-url-anchor"
          title={url}
        >
          <span className="oadp-console-plugin__download-url-truncate">{display}</span>
          {externalIcon}
          <span className="pf-v6-screen-reader oadp-console-plugin__sr-only">{t('downloadUrlOpensNewTabSr')}</span>
        </a>
      )}
      <ClipboardCopyButton
        id={copyBtnId}
        variant="plain"
        hasNoPadding
        onClick={copyToClipboard}
        aria-label={t('downloadUrlCopyAriaLabel')}
      >
        {t('Copy')}
      </ClipboardCopyButton>
    </div>
  );
};
