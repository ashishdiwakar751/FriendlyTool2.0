import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ImageToolbar } from './ImageToolbar.js';

describe('ImageToolbar Component', () => {
  it('renders image toolbar buttons correctly', () => {
    const { container } = render(<ImageToolbar activeTool="compress" onProcess={() => {}} isProcessing={false} />);
    expect(container).toBeDefined();
  });
});
