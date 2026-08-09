import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FilterBar } from './FilterBar.js';

describe('FilterBar Component', () => {
  it('renders table search and filter bar correctly', () => {
    const { container } = render(<FilterBar search="" onSearchChange={() => {}} filter="all" onFilterChange={() => {}} />);
    expect(container).toBeDefined();
  });
});
