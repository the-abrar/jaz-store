import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataTable } from '@/components/dashboard/data-table';

describe('DataTable - empty state', () => {
  const columns = [
    { key: 'name', header: 'Name', render: (item: { name: string; price: number }) => item.name },
    { key: 'price', header: 'Price', render: (item: { name: string; price: number }) => item.price },
  ];

  it('shows empty state message when no data', () => {
    render(<DataTable data={[]} columns={columns} keyExtractor={(item) => item.name} />);

    expect(screen.getByText('No data found.')).toBeInTheDocument();
  });

  it('shows custom empty message when provided', () => {
    render(
      <DataTable
        data={[]}
        columns={columns}
        keyExtractor={(item) => item.name}
        emptyMessage="No products available"
      />,
    );

    expect(screen.getByText('No products available')).toBeInTheDocument();
  });

  it('shows loading skeletons when loading', () => {
    const { container } = render(
      <DataTable
        data={[]}
        columns={columns}
        keyExtractor={(item) => item.name}
        loading
      />,
    );

    // Loading skeletons should be present
    expect(container.querySelectorAll('.animate-pulseSoft').length).toBeGreaterThan(0);
  });

  it('renders rows when data exists', () => {
    const data = [
      { name: 'Product A', price: 100 },
      { name: 'Product B', price: 200 },
    ];
    render(
      <DataTable data={data} columns={columns} keyExtractor={(item) => item.name} />,
    );

    expect(screen.getByText('Product A')).toBeInTheDocument();
    expect(screen.getByText('Product B')).toBeInTheDocument();
  });
});
