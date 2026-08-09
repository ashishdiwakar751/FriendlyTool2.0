import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { BillingLayout } from './BillingLayout.js';

describe('BillingLayout Component', () => {
  it('renders billing section layout wrapper correctly', () => {
    const { getByText } = render(<BillingLayout><div>Billing Content</div></BillingLayout>);
    expect(getByText('Billing Content')).toBeInTheDocument();
  });
});
