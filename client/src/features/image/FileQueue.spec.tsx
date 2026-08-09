import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { FileQueue } from './FileQueue.js';

describe('FileQueue Component (Image)', () => {
  it('renders image file queue correctly', () => {
    const { container } = render(<FileQueue files={[]} onRemoveFile={() => {}} onClearAll={() => {}} />);
    expect(container).toBeDefined();
  });
});
