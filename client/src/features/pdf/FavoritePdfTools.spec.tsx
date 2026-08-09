import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FavoritePdfTools } from './FavoritePdfTools.js';

describe('FavoritePdfTools Component', () => {
  it('renders favorite tools correctly', () => {
    const { container } = render(<FavoritePdfTools onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
