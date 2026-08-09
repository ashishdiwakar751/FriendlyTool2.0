import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { AiLayout } from './AiLayout.js';

describe('AiLayout Component', () => {
  it('renders AI layout wrapper correctly', () => {
    const { getByText } = render(<AiLayout><div>AI Content</div></AiLayout>);
    expect(getByText('AI Content')).toBeInTheDocument();
  });
});
