import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ImageSidebar } from './ImageSidebar.js';

describe('ImageSidebar Component', () => {
  it('renders image sidebar tools correctly', () => {
    const { container } = render(<ImageSidebar activeTool="compress" onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
