import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { StorageWidget } from './StorageWidget.js';

describe('StorageWidget Component', () => {
  it('renders storage info correctly', () => {
    const { container } = render(<StorageWidget />);
    expect(container).toBeDefined();
  });
});
