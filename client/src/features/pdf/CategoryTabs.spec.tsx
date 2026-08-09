import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { CategoryTabs } from './CategoryTabs.js';

describe('CategoryTabs Component (PDF)', () => {
  it('renders category tabs correctly', () => {
    const { container } = render(<CategoryTabs activeCategory="all" onSelectCategory={() => {}} />);
    expect(container).toBeDefined();
  });
});
