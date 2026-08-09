import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PdfLayout } from './PdfLayout.js';

describe('PdfLayout Component', () => {
  it('renders PDF layout wrapper correctly', () => {
    const { getByText } = render(<PdfLayout><div>PDF Content</div></PdfLayout>);
    expect(getByText('PDF Content')).toBeInTheDocument();
  });
});
