import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ToolCard } from './ToolCard.js';

describe('ToolCard Component (Image)', () => {
  it('renders tool card content correctly', () => {
    const tool = { id: 'compress', name: 'Compress Image', description: 'Reduce image file size', category: 'optimization', icon: 'Image' };
    const { getByText } = render(<ToolCard tool={tool as any} onSelect={() => {}} />);
    expect(getByText('Compress Image')).toBeInTheDocument();
  });
});
