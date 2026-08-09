import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FavoriteImageTools } from './FavoriteImageTools.js';

describe('FavoriteImageTools Component', () => {
  it('renders favorite image tools correctly', () => {
    const { container } = render(<FavoriteImageTools onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
