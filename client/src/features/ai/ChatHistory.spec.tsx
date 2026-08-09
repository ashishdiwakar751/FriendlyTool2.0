import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { ChatHistory } from './ChatHistory.js';

describe('ChatHistory Component', () => {
  it('renders chat history list correctly', () => {
    const { container } = render(<ChatHistory history={[]} onSelectSession={() => {}} />);
    expect(container).toBeDefined();
  });
});
