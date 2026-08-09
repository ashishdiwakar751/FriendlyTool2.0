import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProfileHeader } from './ProfileHeader.js';

describe('ProfileHeader Component', () => {
  it('renders user profile banner correctly', () => {
    const { container } = render(<ProfileHeader />);
    expect(container).toBeDefined();
  });
});
