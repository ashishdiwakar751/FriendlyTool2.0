import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ToolShortcuts } from './ToolShortcuts.js';

describe('ToolShortcuts Component', () => {
  it('renders tool shortcuts correctly', () => {
    const { container } = render(<ToolShortcuts />);
    expect(container).toBeDefined();
  });
});
