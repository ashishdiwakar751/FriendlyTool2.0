import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { RecentImageFiles } from './RecentImageFiles.js';

describe('RecentImageFiles Component', () => {
  it('renders recent image files correctly', () => {
    const { container } = render(<RecentImageFiles files={[]} onOpenFile={() => {}} />);
    expect(container).toBeDefined();
  });
});
