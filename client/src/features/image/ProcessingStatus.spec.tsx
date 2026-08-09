import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProcessingStatus } from './ProcessingStatus.js';

describe('ProcessingStatus Component (Image)', () => {
  it('renders processing progress status correctly', () => {
    const { container } = render(<ProcessingStatus progress={45} status="Optimizing Image..." />);
    expect(container).toBeDefined();
  });
});
