import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ReportCard from '../ReportCard';

describe('ReportCard', () => {
  test('renders stats and triggers CSV/PDF export callbacks when readings exist', async () => {
    const user = userEvent.setup();
    const onExportCsv = vi.fn();
    const onExportPdf = vi.fn();

    render(
      <ReportCard
        title="Daily Report"
        subtitle="Selected date only"
        report={{
          type: 'daily',
          hasReadings: true,
          count: 3,
          highest: 140,
          lowest: 95,
          average: 118.3,
          range: { start: '2026-10-15', end: '2026-10-15' },
        }}
        onExportCsv={onExportCsv}
        onExportPdf={onExportPdf}
      />
    );

    expect(screen.getByText('140')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();
    expect(screen.getByText('118.3')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /export daily report as csv/i }));
    await user.click(screen.getByRole('button', { name: /save daily report as pdf/i }));

    expect(onExportCsv).toHaveBeenCalledTimes(1);
    expect(onExportPdf).toHaveBeenCalledTimes(1);
  });

  test('renders empty state without zero stats or export buttons when no readings exist', () => {
    const onAddFirst = vi.fn();

    render(
      <ReportCard
        title="Monthly Report"
        subtitle="Entire previous month"
        report={{
          type: 'monthly',
          hasReadings: false,
          count: 0,
          highest: null,
          lowest: null,
          average: null,
          range: { start: '2026-09-01', end: '2026-09-30' },
        }}
        onAddFirst={onAddFirst}
      />
    );

    expect(screen.getByText('No readings recorded for this period yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /csv/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pdf/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add first reading/i })).toBeInTheDocument();
  });
});
