import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { CouponDialog } from './CouponDialog.js';

describe('CouponDialog Component', () => {
  it('renders promo code redemption modal correctly', () => {
    const { container } = render(<CouponDialog isOpen={true} onClose={() => {}} onApply={() => {}} />);
    expect(container).toBeDefined();
  });
});
