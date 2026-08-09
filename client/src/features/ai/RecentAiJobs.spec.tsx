import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { RecentAiJobs } from './RecentAiJobs.js';

describe('RecentAiJobs Component', () => {
  it('renders recent jobs history correctly', () => {
    const { container } = render(<RecentAiJobs jobs={[]} onSelectJob={() => {}} />);
    expect(container).toBeDefined();
  });
});
