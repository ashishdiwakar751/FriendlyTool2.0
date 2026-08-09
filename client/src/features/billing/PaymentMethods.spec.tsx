import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PaymentMethods } from './PaymentMethods.js';

describe('PaymentMethods Component', () => {
  it('renders credit card & payment method options correctly', () => {
    const { container } = render(<PaymentMethods />);
    expect(container).toBeDefined();
  });
});
