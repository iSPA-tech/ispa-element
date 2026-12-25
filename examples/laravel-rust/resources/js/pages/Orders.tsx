import {
    IBadge,
    ICard,
    IDescriptions,
    IDivider,
    IProgress,
    IStatistic,
    ISteps,
    ITabs,
    ITimeline,
    ITimelineItem,
} from '@ispa-tech/element-react';
import { OrderForm } from '@/components/order-form';
import { OrderTable, type Order } from '@/components/order-table';

export default function Orders({ orders }: { orders: Order[] }) {
    return (
        <main className="mx-auto grid max-w-4xl grid-cols-1 gap-6 px-6 py-10">
            <h1 className="text-2xl font-semibold">Orders</h1>
            <div className="grid gap-6 sm:grid-cols-2">
                <ICard title="Today">
                    <IStatistic title="Orders" value={1284} />
                </ICard>
                <ICard title="This month" extra={<IBadge variant="success">On track</IBadge>}>
                    <IProgress percent={72} aria-label="Goal of the month" />
                </ICard>
            </div>
            <ISteps
                current={1}
                items={[{ title: 'Paid' }, { title: 'Packed' }, { title: 'Sent' }]}
                aria-label="Order 1042"
            />
            <IDescriptions
                bordered
                column={2}
                items={[
                    { label: 'Customer', value: 'An Nguyen' },
                    { label: 'City', value: 'Hue' },
                ]}
            />
            <IDivider />
            <ITabs
                aria-label="Order"
                items={[
                    { key: 'new', label: 'New order', children: <OrderForm /> },
                    { key: 'list', label: 'All orders', children: <OrderTable orders={orders} /> },
                    {
                        key: 'history',
                        label: 'History',
                        children: (
                            <ITimeline aria-label="History">
                                <ITimelineItem color="success">Payment received</ITimelineItem>
                                <ITimelineItem>Packed</ITimelineItem>
                            </ITimeline>
                        ),
                    },
                ]}
            />
        </main>
    );
}
