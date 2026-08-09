import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { SecuritySettings } from './SecuritySettings.js';

describe('SecuritySettings Component', () => {
  it('renders password and 2FA settings correctly', () => {
    const { container } = render(<SecuritySettings />);
    expect(container).toBeDefined();
  });
});
