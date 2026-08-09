import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProfileLayout } from './ProfileLayout.js';

describe('ProfileLayout Component', () => {
  it('renders profile layout wrapper correctly', () => {
    const { getByText } = render(<ProfileLayout><div>Profile Content</div></ProfileLayout>);
    expect(getByText('Profile Content')).toBeInTheDocument();
  });
});
