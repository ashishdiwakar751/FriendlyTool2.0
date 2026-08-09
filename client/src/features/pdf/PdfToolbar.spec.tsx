import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PdfToolbar } from './PdfToolbar.js';

describe('PdfToolbar Component', () => {
  it('renders action toolbar correctly', () => {
    const { container } = render(<PdfToolbar activeTool="merge" onProcess={() => {}} isProcessing={false} />);
    expect(container).toBeDefined();
  });
});
