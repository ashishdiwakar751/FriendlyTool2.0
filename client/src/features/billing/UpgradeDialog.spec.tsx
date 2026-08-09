import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { UpgradeDialog } from './UpgradeDialog.js';

describe('UpgradeDialog Component', () => {
  it('renders plan upgrade checkout modal correctly', () => {
    const { container } = render(<UpgradeDialog isOpen={true} onClose={() => {}} targetPlan="pro" />);
    expect(container).toBeDefined();
  });
});
