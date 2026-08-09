import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PersonalInfo } from './PersonalInfo.js';

describe('PersonalInfo Component', () => {
  it('renders personal info edit form correctly', () => {
    const { container } = render(<PersonalInfo />);
    expect(container).toBeDefined();
  });
});
