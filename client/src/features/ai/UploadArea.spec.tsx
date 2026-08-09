import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { UploadArea } from './UploadArea.js';

describe('UploadArea Component (AI)', () => {
  it('renders upload zone correctly', () => {
    const { container } = render(<UploadArea onFilesSelected={() => {}} />);
    expect(container).toBeDefined();
  });
});
