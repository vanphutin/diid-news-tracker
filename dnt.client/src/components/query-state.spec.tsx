// @vitest-environment happy-dom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QueryState } from './query-state.js';
describe('query state seam', () => {
  it('shows accessible loading, error and empty states', () => {
    const { rerender } = render(
      <QueryState loading error={null} empty={false}>
        data
      </QueryState>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    rerender(
      <QueryState loading={false} error={new Error('offline')} empty={false}>
        data
      </QueryState>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('offline');
    rerender(
      <QueryState loading={false} error={null} empty>
        data
      </QueryState>,
    );
    expect(screen.getByText(/No data/)).toBeInTheDocument();
  });
});
