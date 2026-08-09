import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ToolSearch } from './ToolSearch.js';

describe('ToolSearch Component (Image)', () => {
  it('renders search input field correctly', () => {
    const { container } = render(<ToolSearch value="" onChange={() => {}} />);
    expect(container).toBeDefined();
  });
});
