import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ConnectedAccounts } from './ConnectedAccounts.js';

describe('ConnectedAccounts Component', () => {
  it('renders connected social accounts correctly', () => {
    const { container } = render(<ConnectedAccounts />);
    expect(container).toBeDefined();
  });
});
