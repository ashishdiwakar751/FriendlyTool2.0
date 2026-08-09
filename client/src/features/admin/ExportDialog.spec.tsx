import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ExportDialog } from './ExportDialog.js';

describe('ExportDialog Component', () => {
  it('renders export dialog correctly when open', () => {
    const { container } = render(<ExportDialog isOpen={true} onClose={() => {}} onExport={() => {}} />);
    expect(container).toBeDefined();
  });
});
