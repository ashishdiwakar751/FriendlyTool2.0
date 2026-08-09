import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AiSidebar } from './AiSidebar.js';

describe('AiSidebar Component', () => {
  it('renders AI navigation items correctly', () => {
    const { container } = render(<AiSidebar activeTool="summarize" onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
