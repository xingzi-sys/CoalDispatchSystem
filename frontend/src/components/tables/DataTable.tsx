import React from 'react';
import { Table } from 'antd';
import type { TableProps, TablePaginationConfig } from 'antd';
import type { SorterResult, FilterValue } from 'antd/es/table/interface';

interface DataTableProps<T> extends TableProps<T> {
  onPageChange?: (page: number, pageSize: number) => void;
  onSortChange?: (field: string, order: 'ascend' | 'descend' | null) => void;
  onFilterChange?: (filters: Record<string, FilterValue | null>) => void;
  currentPage?: number;
  pageSize?: number;
  total?: number;
}

function DataTable<T extends object>({
  onPageChange,
  onSortChange,
  onFilterChange,
  currentPage = 1,
  pageSize = 10,
  total = 0,
  ...props
}: DataTableProps<T>) {
  const handleTableChange = (
    pagination: TablePaginationConfig,
    filters: Record<string, FilterValue | null>,
    sorter: SorterResult<T> | SorterResult<T>[]
  ) => {
    if (onPageChange && pagination.current && pagination.pageSize) {
      onPageChange(pagination.current, pagination.pageSize);
    }

    if (onSortChange && !Array.isArray(sorter) && sorter.field) {
      onSortChange(
        sorter.field as string,
        sorter.order as 'ascend' | 'descend' | null
      );
    }

    if (onFilterChange) {
      onFilterChange(filters);
    }
  };

  return (
    <Table<T>
      {...props}
      pagination={{
        current: currentPage,
        pageSize: pageSize,
        total: total,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (total) => `共 ${total} 条`,
        ...props.pagination,
      }}
      onChange={handleTableChange}
    />
  );
}

export default DataTable;
