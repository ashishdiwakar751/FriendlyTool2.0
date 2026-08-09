import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AuthLayout } from './AuthLayout.js';

describe('AuthLayout Component', () => {
  it('renders auth layout container correctly', () => {
    const { getByText } = render(<AuthLayout title="Welcome" subtitle="Sign in to continue"><div>Form</div></AuthLayout>);
    expect(getByText('Welcome')).toBeInTheDocument();
  });
});
