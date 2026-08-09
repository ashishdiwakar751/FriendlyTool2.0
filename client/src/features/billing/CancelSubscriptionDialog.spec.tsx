import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { CancelSubscriptionDialog } from './CancelSubscriptionDialog.js';

describe('CancelSubscriptionDialog Component', () => {
  it('renders subscription cancellation modal dialog correctly', () => {
    const { container } = render(<CancelSubscriptionDialog isOpen={true} onClose={() => {}} onConfirm={() => {}} />);
    expect(container).toBeDefined();
  });
});
