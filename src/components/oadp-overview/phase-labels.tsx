import * as React from 'react';
import { Label } from '@patternfly/react-core';

export type LabelColor = React.ComponentProps<typeof Label>['color'];

export function requestPhaseLabel(phase?: string): { text: string; color: LabelColor } {
  const p = (phase ?? '').toLowerCase();
  if (p === 'created') {
    return { text: phase ?? '—', color: 'blue' };
  }
  if (p === 'new') {
    return { text: phase ?? '—', color: 'teal' };
  }
  if (p === 'backingoff') {
    return { text: phase ?? '—', color: 'orange' };
  }
  if (p === 'deleting') {
    return { text: phase ?? '—', color: 'purple' };
  }
  return phase ? { text: phase, color: 'grey' } : { text: '—', color: 'grey' };
}

export function RequestPhaseLabel({ phase }: { phase?: string }) {
  const { text, color } = requestPhaseLabel(phase);
  return (
    <Label color={color} isCompact>
      {text}
    </Label>
  );
}

export function phaseLabel(phase?: string): { text: string; color: LabelColor } {
  const p = (phase ?? '').toLowerCase();
  if (p === 'completed') {
    return { text: phase ?? '—', color: 'blue' };
  }
  if (p === 'failed' || p === 'failedvalidation') {
    return { text: phase ?? '—', color: 'orange' };
  }
  if (p === 'partiallyfailed' || p === 'deleting') {
    return { text: phase ?? '—', color: 'purple' };
  }
  if (p === 'inprogress' || p === 'waitingforpluginoperations' || p === 'uploading' || p === 'new') {
    return { text: phase ?? '—', color: 'teal' };
  }
  return phase ? { text: phase, color: 'grey' } : { text: '—', color: 'grey' };
}

export function PhaseLabel({ phase }: { phase?: string }) {
  const { text, color } = phaseLabel(phase);
  return (
    <Label color={color} isCompact>
      {text}
    </Label>
  );
}
