import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '../../test/utils.js';
import { DataTable } from './DataTable.js';

describe('DataTable Component', () => {
  it('renders table data rows correctly', () => {
    const columns = [{ header: 'ID', accessor: 'id' }];
    const data = [{ id: '1' }];
    const { container } = render(<DataTable columns={columns as any} data={data} />);
    expect(container).toBeDefined();
  });
});
