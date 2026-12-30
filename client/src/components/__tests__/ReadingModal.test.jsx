import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ReadingModal from '../ReadingModal';
import api from '../../api/client';
import { getTodayDateString } from '../../utils/constants';

vi.mock('../../api/client', () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
  },
  getApiErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
}));

describe('ReadingModal', () => {
  const today = getTodayDateString();

  test('shows validation error when glucose value is missing', async () => {
    const user = userEvent.setup();
    render(
      <ReadingModal
        open
        mode="create"
        defaultDate={today}
        defaultSlot="MORNING"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('rejects non-integer and out-of-range glucose values', async () => {
    const user = userEvent.setup();
    render(
      <ReadingModal
        open
        mode="create"
        defaultDate={today}
        defaultSlot="AFTER_LUNCH"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    await user.type(input, '125.5');
    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByText('Value must be a whole number.')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '35');
    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '650');
    await user.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('submits valid new reading and calls onSaved', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    api.post.mockResolvedValueOnce({
      data: {
        message: 'Reading added successfully.',
        data: { id: 'r-1', date: today, slot: 'AFTER_LUNCH', value: 132 },
      },
    });

    render(
      <ReadingModal
        open
        mode="create"
        defaultDate={today}
        defaultSlot="AFTER_LUNCH"
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '132');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/readings', {
        date: today,
        slot: 'AFTER_LUNCH',
        value: 132,
      });
      expect(onSaved).toHaveBeenCalledWith(
        { id: 'r-1', date: today, slot: 'AFTER_LUNCH', value: 132 },
        'Reading added successfully.'
      );
    });
  });

  test('prepopulates and updates an existing reading in edit mode', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    api.put.mockResolvedValueOnce({
      data: {
        message: 'Reading updated successfully.',
        data: { id: 'r-2', date: '2026-10-15', slot: 'MORNING', value: 101 },
      },
    });

    render(
      <ReadingModal
        open
        mode="edit"
        initialReading={{ id: 'r-2', date: '2026-10-15', slot: 'MORNING', value: 95 }}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    expect(input).toHaveValue('95');

    await user.clear(input);
    await user.type(input, '101');
    await user.click(screen.getByRole('button', { name: /update reading/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/readings/r-2', {
        date: '2026-10-15',
        slot: 'MORNING',
        value: 101,
      });
      expect(onSaved).toHaveBeenCalled();
    });
  });

  test('displays server duplicate slot error and closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    api.post.mockRejectedValueOnce({
      response: {
        data: {
          message: 'You already have an After lunch reading for this date.',
        },
      },
    });

    render(
      <ReadingModal
        open
        mode="create"
        defaultDate={today}
        defaultSlot="AFTER_LUNCH"
        onClose={onClose}
        onSaved={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '128');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
