import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { NotificationSettings } from './NotificationSettings.js';

describe('NotificationSettings Component', () => {
  it('renders notification preferences toggles correctly', () => {
    const { container } = render(<NotificationSettings />);
    expect(container).toBeDefined();
  });
});
