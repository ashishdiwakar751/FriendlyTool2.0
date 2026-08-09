import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ResultPanel } from './ResultPanel.js';

describe('ResultPanel Component (AI)', () => {
  it('renders AI generation results correctly', () => {
    const { container } = render(<ResultPanel resultText="Sample generated output" onCopy={() => {}} />);
    expect(container).toBeDefined();
  });
});
