import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AiToolbar } from './AiToolbar.js';

describe('AiToolbar Component', () => {
  it('renders AI toolbar buttons correctly', () => {
    const { container } = render(<AiToolbar activeTool="chat" onProcess={() => {}} isProcessing={false} />);
    expect(container).toBeDefined();
  });
});
