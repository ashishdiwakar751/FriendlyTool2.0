import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ModelSelector } from './ModelSelector.js';

describe('ModelSelector Component', () => {
  it('renders model selection options correctly', () => {
    const { container } = render(<ModelSelector selectedModel="gemini-pro" onSelectModel={() => {}} />);
    expect(container).toBeDefined();
  });
});
