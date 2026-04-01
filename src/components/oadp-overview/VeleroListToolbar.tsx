import * as React from 'react';
import { useTranslation } from 'react-i18next';
import {
  MenuToggle,
  type MenuToggleElement,
  Pagination,
  SearchInput,
  Select,
  SelectList,
  SelectOption,
  Toolbar,
  ToolbarContent,
  ToolbarFilter,
  ToolbarGroup,
  ToolbarItem,
  ToolbarToggleGroup,
} from '@patternfly/react-core';
import { FilterIcon } from '@patternfly/react-icons';

import type { OutcomeBucket, VeleroListToolbarProps } from './types';

import { outcomeFilterLabel } from './outcome-filter-label';

/** Console-style list toolbar (PatternFly Toolbar). See SDK `ListPageFilter` / `useListPageFilter` for the built-in console variant. */
export const VeleroListToolbar: React.FC<VeleroListToolbarProps> = ({
  uniqueId,
  nameQuery,
  onNameQueryChange,
  showOutcomeFilter = false,
  outcomeFilter = null,
  onOutcomeFilterChange = () => undefined,
  pagination,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [outcomeOpen, setOutcomeOpen] = React.useState(false);

  const outcomeChipLabels =
    outcomeFilter === null ? [] : [outcomeFilterLabel(outcomeFilter, t)];

  const clearOutcome = React.useCallback(() => onOutcomeFilterChange(null), [onOutcomeFilterChange]);

  const outcomeSelectToggle = (toggleRef: React.Ref<MenuToggleElement>) => (
    <MenuToggle
      ref={toggleRef}
      onClick={() => setOutcomeOpen((o) => !o)}
      isExpanded={outcomeOpen}
      style={{ minWidth: '12rem', maxWidth: '20rem' } as React.CSSProperties}
    >
      {outcomeFilter === null ? t('Filter by status') : outcomeFilterLabel(outcomeFilter, t)}
    </MenuToggle>
  );

  const onOutcomeSelect = (
    _event: React.MouseEvent<Element, MouseEvent> | undefined,
    value: string | number | undefined,
  ) => {
    setOutcomeOpen(false);
    if (value === 'all' || value === undefined) {
      onOutcomeFilterChange(null);
      return;
    }
    onOutcomeFilterChange(value as OutcomeBucket);
  };

  const filterGroup =
    showOutcomeFilter ? (
      <ToolbarGroup variant="filter-group">
        <ToolbarFilter
          categoryName={t('Status')}
          labels={outcomeChipLabels}
          deleteLabel={() => clearOutcome()}
          deleteLabelGroup={() => clearOutcome()}
        >
          <Select
            id={`oadp-outcome-select-${uniqueId}`}
            isOpen={outcomeOpen}
            selected={outcomeFilter ?? 'all'}
            onSelect={onOutcomeSelect}
            onOpenChange={setOutcomeOpen}
            toggle={outcomeSelectToggle}
            shouldFocusToggleOnSelect
            aria-label={t('Filter by status')}
          >
            <SelectList>
              <SelectOption value="all">{t('All outcomes')}</SelectOption>
              <SelectOption value="ok">{t('Completed')}</SelectOption>
              <SelectOption value="fail">{t('Failed')}</SelectOption>
              <SelectOption value="active">{t('In progress')}</SelectOption>
              <SelectOption value="unknown">{t('Unknown')}</SelectOption>
            </SelectList>
          </Select>
        </ToolbarFilter>
      </ToolbarGroup>
    ) : null;

  return (
    <Toolbar
      id={`oadp-list-toolbar-${uniqueId}`}
      className="oadp-console-plugin__list-toolbar pf-m-toggle-group-container"
      collapseListedFiltersBreakpoint="xl"
      clearAllFilters={
        showOutcomeFilter
          ? () => {
              onNameQueryChange('');
              clearOutcome();
            }
          : () => onNameQueryChange('')
      }
    >
      <ToolbarContent className="oadp-console-plugin__list-toolbar-content">
        <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="xl">
          <ToolbarItem className="oadp-console-plugin__toolbar-search">
            <SearchInput
              placeholder={t('Search by name')}
              value={nameQuery}
              onChange={(_e, v) => onNameQueryChange(v)}
              onClear={() => onNameQueryChange('')}
              aria-label={t('Search by name')}
            />
          </ToolbarItem>
          {filterGroup}
        </ToolbarToggleGroup>
        {pagination ? (
          <ToolbarItem variant="pagination" align={{ default: 'alignEnd' }}>
            <Pagination
              itemCount={pagination.itemCount}
              page={pagination.page}
              perPage={pagination.perPage}
              onSetPage={pagination.onSetPage}
              onPerPageSelect={pagination.onPerPageSelect}
              widgetId={`oadp-pag-${uniqueId}`}
              ouiaId={`OadpPagination-${uniqueId}`}
              isCompact
              titles={{
                items: t('items'),
                page: '',
                pages: '',
                itemsPerPage: t('Items per page'),
                perPageSuffix: t('per page'),
                toFirstPageAriaLabel: t('Go to first page'),
                toPreviousPageAriaLabel: t('Go to previous page'),
                toNextPageAriaLabel: t('Go to next page'),
                toLastPageAriaLabel: t('Go to last page'),
                optionsToggleAriaLabel: t('Items per page'),
                currPageAriaLabel: t('Current page'),
                paginationAriaLabel: t('Pagination'),
                ofWord: t('of'),
              }}
            />
          </ToolbarItem>
        ) : null}
      </ToolbarContent>
    </Toolbar>
  );
};
