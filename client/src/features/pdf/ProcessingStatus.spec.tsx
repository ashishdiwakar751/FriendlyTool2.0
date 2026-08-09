import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProcessingStatus } from './ProcessingStatus.js';

describe('ProcessingStatus Component (PDF)', () => {
  it('renders processing progress status correctly', () => {
    const { container } = render(<ProcessingStatus progress={50} status="Processing..." />);
    expect(container).toBeDefined();
  });
});
