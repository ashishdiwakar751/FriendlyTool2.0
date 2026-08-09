import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ToolCard } from './ToolCard.js';

describe('ToolCard Component (PDF)', () => {
  it('renders tool details correctly', () => {
    const tool = { id: 'merge', name: 'Merge PDF', description: 'Combine multiple PDFs into one', category: 'basic', icon: 'FileText' };
    const { getByText } = render(<ToolCard tool={tool as any} onSelect={() => {}} />);
    expect(getByText('Merge PDF')).toBeInTheDocument();
  });
});
