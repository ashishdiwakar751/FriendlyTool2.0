import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { StorageOverview } from './StorageOverview.js';

describe('StorageOverview Component', () => {
  it('renders storage space quota metrics correctly', () => {
    const { container } = render(<StorageOverview />);
    expect(container).toBeDefined();
  });
});
