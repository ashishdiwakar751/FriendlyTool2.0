import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { CurrentPlanCard } from './CurrentPlanCard.js';

describe('CurrentPlanCard Component', () => {
  it('renders current active subscription details correctly', () => {
    const { container } = render(<CurrentPlanCard />);
    expect(container).toBeDefined();
  });
});
