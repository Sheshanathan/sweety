import {
  escapeCsvCell,
  escapeHtml,
  slugifyFilenamePart,
  buildReportFilename,
  buildReadingsCsv,
  buildReportCsv,
} from '../exportReport';

describe('exportReport utilities', () => {
  test('escapes quotes and neutralizes CSV formula injection', () => {
    expect(escapeCsvCell('Hello "World"')).toBe('"Hello ""World"""');
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeCsvCell('+123')).toBe('"\'+123"');
    expect(escapeCsvCell('@evil')).toBe('"\'@evil"');
  });

  test('escapes HTML special characters safely', () => {
    expect(escapeHtml('<script>"alert&1"</script>')).toBe(
      '&lt;script&gt;&quot;alert&amp;1&quot;&lt;/script&gt;'
    );
  });

  test('builds clean filenames', () => {
    expect(slugifyFilenamePart('Dr. Sweety Care!')).toBe('dr-sweety-care');
    expect(
      buildReportFilename({
        ownerName: 'Sweety Demo',
        report: { type: 'daily', range: { start: '2026-12-31', end: '2026-12-31' } },
        extension: 'csv',
      })
    ).toBe('sweety-sweety-demo-daily-2026-12-31.csv');

    expect(
      buildReportFilename({
        report: { type: 'monthly', range: { start: '2026-11-01', end: '2026-11-30' } },
        extension: 'pdf',
      })
    ).toBe('sweety-monthly-2026-11-01_to_2026-11-30.pdf');
  });

  test('builds readings CSV with header and status classification', () => {
    const csv = buildReadingsCsv([
      { date: '2026-12-31', slot: 'MORNING', slotLabel: 'Morning (fasting)', value: 98 },
      { date: '2026-12-31', slot: 'AFTER_LUNCH', slotLabel: 'After lunch', value: 195 },
    ]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('"Date","Time Slot","Glucose (mg/dL)","Status"');
    expect(lines[1]).toBe('"2026-12-31","Morning (fasting)","98","In range"');
    expect(lines[2]).toBe('"2026-12-31","After lunch","195","High"');
  });

  test('builds daily and monthly report CSV summaries accurately', () => {
    const dailyCsv = buildReportCsv({
      title: 'Daily Report',
      ownerName: 'Sweety Demo',
      ownerEmail: 'demo@sweety.com',
      report: {
        type: 'daily',
        hasReadings: true,
        count: 1,
        highest: 112,
        lowest: 112,
        average: 112,
        range: { start: '2026-12-31', end: '2026-12-31' },
        readings: [{ date: '2026-12-31', slot: 'MORNING', slotLabel: 'Morning (fasting)', value: 112 }],
      },
    });
    expect(dailyCsv).toContain('"Average (mg/dL)","112.0"');
    expect(dailyCsv).toContain('"Morning (fasting)","112","In range"');

    const monthlyCsv = buildReportCsv({
      title: 'Monthly Report',
      ownerName: 'Sweety Demo',
      ownerEmail: 'demo@sweety.com',
      report: {
        type: 'monthly',
        hasReadings: true,
        count: 3,
        highest: 140,
        lowest: 90,
        average: 115.3,
        range: { start: '2026-11-01', end: '2026-11-30' },
        dailySeries: [{ date: '2026-11-02', average: 115.3, lowest: 90, highest: 140, count: 3 }],
      },
    });
    expect(monthlyCsv).toContain('"2026-11-01 to 2026-11-30"');
    expect(monthlyCsv).toContain('"2026-11-02","115.3","90","140","3"');
  });
});
