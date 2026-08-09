import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PromptEditor } from './PromptEditor.js';

describe('PromptEditor Component', () => {
  it('renders prompt text editor correctly', () => {
    const { container } = render(<PromptEditor prompt="" onChange={() => {}} onSubmit={() => {}} />);
    expect(container).toBeDefined();
  });
});
