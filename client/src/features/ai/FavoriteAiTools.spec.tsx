import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FavoriteAiTools } from './FavoriteAiTools.js';

describe('FavoriteAiTools Component', () => {
  it('renders favorite AI tools correctly', () => {
    const { container } = render(<FavoriteAiTools onSelectTool={() => {}} />);
    expect(container).toBeDefined();
  });
});
