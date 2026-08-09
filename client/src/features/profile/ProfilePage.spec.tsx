import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProfilePage } from './ProfilePage.js';

describe('ProfilePage Component', () => {
  it('renders profile main container page correctly', () => {
    const { container } = render(<ProfilePage />);
    expect(container).toBeDefined();
  });
});
