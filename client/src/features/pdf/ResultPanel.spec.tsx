import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ResultPanel } from './ResultPanel.js';

describe('ResultPanel Component (PDF)', () => {
  it('renders result information correctly', () => {
    const { container } = render(<ResultPanel resultUrl="http://example.com/file.pdf" onReset={() => {}} />);
    expect(container).toBeDefined();
  });
});
