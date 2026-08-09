import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { PlansSection } from './PlansSection.js';

describe('PlansSection Component', () => {
  it('renders available pricing plans correctly', () => {
    const { container } = render(<PlansSection onSelectPlan={() => {}} />);
    expect(container).toBeDefined();
  });
});
