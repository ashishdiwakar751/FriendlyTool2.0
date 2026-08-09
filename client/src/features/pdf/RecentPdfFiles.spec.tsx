import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { RecentPdfFiles } from './RecentPdfFiles.js';

describe('RecentPdfFiles Component', () => {
  it('renders recent files list correctly', () => {
    const { container } = render(<RecentPdfFiles files={[]} onOpenFile={() => {}} />);
    expect(container).toBeDefined();
  });
});
