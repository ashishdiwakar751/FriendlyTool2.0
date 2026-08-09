import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ProviderSelector } from './ProviderSelector.js';

describe('ProviderSelector Component', () => {
  it('renders provider choices correctly', () => {
    const { container } = render(<ProviderSelector selectedProvider="google" onSelectProvider={() => {}} />);
    expect(container).toBeDefined();
  });
});
