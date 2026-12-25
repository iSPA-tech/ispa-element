import { IButton, IDrawer, ITable, ITag } from '@ispa-tech/element-react';
import { useState } from 'react';

export type Order = { id: number; customer: string; total: number; paid: boolean };

export function OrderTable({ orders }: { orders: Order[] }) {
    const [order, setOrder] = useState<Order>();

    return (
        <>
            <ITable
                rowKey="id"
                size="middle"
                dataSource={orders}
                rowSelection={{}}
                pagination={{ defaultPageSize: 5 }}
                columns={[
                    {
                        title: 'Order',
                        dataIndex: 'id',
                        render: (_, row) => (
                            <IButton variant="link" onClick={() => setOrder(row)}>
                                {row.id}
                            </IButton>
                        ),
                    },
                    {
                        title: 'Customer',
                        dataIndex: 'customer',
                        sorter: (a, b) => a.customer.localeCompare(b.customer),
                    },
                    { title: 'Total', dataIndex: 'total', align: 'right', sorter: (a, b) => a.total - b.total },
                    {
                        title: 'State',
                        dataIndex: 'paid',
                        render: (paid) => <ITag color={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Open'}</ITag>,
                    },
                ]}
            />
            <IDrawer open={Boolean(order)} title={`Order ${order?.id ?? ''}`} onClose={() => setOrder(undefined)}>
                {order?.customer}: {order?.total}
            </IDrawer>
        </>
    );
}
