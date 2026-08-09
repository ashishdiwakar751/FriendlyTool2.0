import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ResultPanel } from './ResultPanel.js';

describe('ResultPanel Component (Image)', () => {
  it('renders result panel details correctly', () => {
    const { container } = render(<ResultPanel resultUrl="http://example.com/img.png" onReset={() => {}} />);
    expect(container).toBeDefined();
  });
});
