import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ToolsSection } from './ToolsSection.js';

describe('ToolsSection Component', () => {
  it('renders popular tools showcase correctly', () => {
    const { container } = render(<ToolsSection />);
    expect(container).toBeDefined();
  });
});
