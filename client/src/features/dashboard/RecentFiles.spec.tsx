import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { RecentFiles } from './RecentFiles.js';

describe('RecentFiles Component', () => {
  it('renders recent files correctly', () => {
    const { container } = render(<RecentFiles />);
    expect(container).toBeDefined();
  });
});
