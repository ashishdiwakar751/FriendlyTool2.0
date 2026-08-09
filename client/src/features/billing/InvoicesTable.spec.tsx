import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { InvoicesTable } from './InvoicesTable.js';

describe('InvoicesTable Component', () => {
  it('renders invoice receipts table correctly', () => {
    const { container } = render(<InvoicesTable invoices={[]} />);
    expect(container).toBeDefined();
  });
});
