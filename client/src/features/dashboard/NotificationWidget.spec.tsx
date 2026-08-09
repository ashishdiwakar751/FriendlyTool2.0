import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { NotificationWidget } from './NotificationWidget.js';

describe('NotificationWidget Component', () => {
  it('renders correctly', () => {
    const { container } = render(<NotificationWidget />);
    expect(container).toBeDefined();
  });
});
