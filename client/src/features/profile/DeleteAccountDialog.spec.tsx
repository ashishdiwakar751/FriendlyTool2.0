import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { DeleteAccountDialog } from './DeleteAccountDialog.js';

describe('DeleteAccountDialog Component', () => {
  it('renders account deletion modal dialog correctly', () => {
    const { container } = render(<DeleteAccountDialog isOpen={true} onClose={() => {}} onDelete={() => {}} />);
    expect(container).toBeDefined();
  });
});
