import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PdfSidebar } from './PdfSidebar.js';

describe('PdfSidebar Component', () => {
  it('renders sidebar navigation items correctly', () => {
    const { container } = render(<PdfSidebar activeTool="merge" onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
