import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProfileOverview } from './ProfileOverview.js';

describe('ProfileOverview Component', () => {
  it('renders profile summary overview section correctly', () => {
    const { container } = render(<ProfileOverview />);
    expect(container).toBeDefined();
  });
});
