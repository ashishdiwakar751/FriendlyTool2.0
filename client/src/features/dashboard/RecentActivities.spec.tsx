import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { RecentActivities } from './RecentActivities.js';

describe('RecentActivities Component', () => {
  it('renders recent activities correctly', () => {
    const { container } = render(<RecentActivities />);
    expect(container).toBeDefined();
  });
});
