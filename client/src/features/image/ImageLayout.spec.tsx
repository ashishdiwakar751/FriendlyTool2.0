import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ImageLayout } from './ImageLayout.js';

describe('ImageLayout Component', () => {
  it('renders image layout wrapper correctly', () => {
    const { getByText } = render(<ImageLayout><div>Image Content</div></ImageLayout>);
    expect(getByText('Image Content')).toBeInTheDocument();
  });
});
