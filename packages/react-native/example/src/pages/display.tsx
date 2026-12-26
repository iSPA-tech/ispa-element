import {
  IActionBar, IAlert, IAttentionStrip, IAvatar, IAvatarGroup, IBadge, IBadgeCount, IButton, ICard, icons, IDivider, IEmpty, IIcon, IProgress, IResult, ISkeleton, ISpin, ITag,
  useIspaConfig,
} from '@ispa-tech/element-react-native'
import { Text, View } from 'react-native'
import { Holds, Row, type GalleryEntry } from '../gallery'

const badges = ['default', 'primary', 'secondary', 'success', 'warning', 'danger', 'info'] as const

const Stack = ({ children }: { children: React.ReactNode }) => <View style={{ gap: 12 }}>{children}</View>
const Wide = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 24, rowGap: 16 }}>{children}</View>

function Line({ children }: { children: string }) {
  const { theme } = useIspaConfig()
  return <Text style={{ fontSize: 15, color: theme.colors.ink }}>{children}</Text>
}

export const entries: GalleryEntry[] = [
  {
    name: 'Badges',
    render: () => (
      <Row>
        {badges.map((variant) => <IBadge key={variant} variant={variant}>{variant === 'default' ? 'neutral' : variant}</IBadge>)}
        <IBadge variant="success" dot>Paid</IBadge>
        <Holds first={true as boolean}>
          {(shown, set) =>
            shown ? <IBadge variant="primary" dismissible onDismiss={() => set(false)}>In stock</IBadge> : <IButton size="sm" onPress={() => set(true)}>Show filter</IButton>
          }
        </Holds>
      </Row>
    ),
  },
  {
    name: 'Badge counts',
    render: () => (
      <Wide>
        <IBadgeCount count={12}><IButton>Inbox</IButton></IBadgeCount>
        <IBadgeCount count={250}><IButton>Orders</IButton></IBadgeCount>
        <IBadgeCount dot label="New messages"><IButton shape="flat" accessibilityLabel="Messages" icon={<IIcon icon={icons.list} />} /></IBadgeCount>
        <IBadgeCount status="success" text="Open" />
        <IBadgeCount status="processing" text="Packing" />
      </Wide>
    ),
  },
  {
    name: 'Tags',
    render: () => (
      <Row>
        <ITag>Draft</ITag>
        <ITag color="success">Delivered</ITag>
        <ITag color="processing">Shipping</ITag>
        <ITag color="warning">Late</ITag>
        <ITag color="error">Refused</ITag>
        <ITag color="magenta">Gift</ITag>
        <ITag color="cyan">Online</ITag>
        <ITag color="purple" icon={<IIcon icon={icons.star} />}>VIP</ITag>
        <ITag color="#1e3a8a">Wholesale</ITag>
        <ITag closable>Hanoi</ITag>
        <ITag color="blue" closable>This week</ITag>
      </Row>
    ),
  },
  {
    name: 'Avatars',
    render: () => (
      <Row>
        <IAvatar alt="Guest" size="sm" />
        <IAvatar alt="Lan Tran">LT</IAvatar>
        <IAvatar alt="Minh Vo" size="lg">MV</IAvatar>
        <IAvatar alt="Head office" size="lg" shape="square">HQ</IAvatar>
      </Row>
    ),
  },
  { name: 'People on the task', render: () => <IAvatarGroup items={['Lan Tran', 'Minh Vo', 'An Le', 'Binh Pham', 'Chi Do', 'Dung Ho'].map((name) => ({ name }))} /> },
  {
    name: 'Cards',
    render: () => (
      <Stack>
        <ICard title="Delivery" extra={<IButton size="sm" variant="link">Edit</IButton>}>12 Hang Bac, Hoan Kiem, Hanoi. Leave the parcel with the guard.</ICard>
        <ICard size="small" title="Today" loading />
      </Stack>
    ),
  },
  {
    name: 'Dividers',
    render: () => (
      <View>
        <Line>Items in your order</Line>
        <IDivider />
        <Line>Delivery and payment</Line>
        <IDivider orientation="left">Older orders</IDivider>
        <IDivider dashed>or</IDivider>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Line>Edit</Line>
          <IDivider type="vertical" />
          <Line>Copy</Line>
          <IDivider type="vertical" />
          <Line>Print</Line>
        </View>
      </View>
    ),
  },
  {
    name: 'Nothing to show',
    render: () => (
      <Stack>
        <IEmpty title="No orders yet" description="Orders show here as soon as a customer buys something." action={<IButton variant="primary">Share your shop</IButton>} />
        <IEmpty simple />
      </Stack>
    ),
  },
  {
    name: 'Result of a payment',
    render: () => (
      <IResult
        status="success"
        title="Payment received"
        subTitle="Order 2041 will be packed today."
        extra={
          <>
            <IButton variant="primary">View order</IButton>
            <IButton>New sale</IButton>
          </>
        }
      />
    ),
  },
  { name: 'A page that is not there', render: () => <IResult status="404" title="Page not found">The product may have been removed from the shop.</IResult> },
  { name: 'Skeleton', render: () => <Stack><ISkeleton avatar /><ISkeleton lines={2} /></Stack> },
  {
    name: 'Spinners',
    render: () => (
      <Wide>
        <ISpin size="sm" />
        <ISpin />
        <ISpin size="lg" />
        <ISpin tip="Fetching orders" />
      </Wide>
    ),
  },
  {
    name: 'Loading over content',
    render: () => (
      <Holds first={true as boolean}>
        {(spinning, set) => (
          <Stack>
            <ISpin spinning={spinning} tip="Updating prices">
              <ICard size="small" title="Price list">{'Coffee beans, 500 g\nGreen tea, 100 g\nHoney, 350 ml'}</ICard>
            </ISpin>
            <IButton block onPress={() => set(!spinning)}>{spinning ? 'Stop' : 'Update again'}</IButton>
          </Stack>
        )}
      </Holds>
    ),
  },
  {
    name: 'Progress',
    render: () => (
      <Stack>
        <IProgress percent={35} label="Upload" />
        <IProgress percent={100} />
        <IProgress percent={62} status="exception" />
        <IProgress percent={80} strokeColor="warning" size="small" label="Storage used" />
        <Row>
          <IProgress percent={68} type="circle" />
          <IProgress percent={100} type="circle" size="small" />
        </Row>
      </Stack>
    ),
  },
  {
    name: 'Alerts',
    render: () => (
      <Stack>
        <IAlert>The shop is closed on Sunday.</IAlert>
        <IAlert variant="info">A new price list is available.</IAlert>
        <IAlert variant="success" dismissible>Your changes are saved.</IAlert>
        <IAlert variant="danger" accent>The card was declined.</IAlert>
      </Stack>
    ),
  },
  {
    name: 'Alert with a title and an action',
    render: () => (
      <IAlert variant="warning" title="Low stock" dismissible action={<IButton size="sm">Restock</IButton>}>
        Three products are almost sold out.
      </IAlert>
    ),
  },
  {
    name: 'Action bars',
    render: () => (
      <Stack>
        <IActionBar open actions={<><IButton variant="ghost">Discard</IButton><IButton variant="primary">Save</IButton></>} />
        <Holds first={3}>
          {(count, set) =>
            count === 0 ? (
              <IButton onPress={() => set(3)}>Select products</IButton>
            ) : (
              <IActionBar open variant="bulk" count={count} actions={<><IButton variant="ghost" onPress={() => set(0)}>Clear</IButton><IButton danger>Delete</IButton></>} />
            )
          }
        </Holds>
      </Stack>
    ),
  },
  {
    name: 'Needs attention',
    render: () => (
      <IAttentionStrip
        items={[
          { key: 'orders_waiting', count: 4, label: 'Orders waiting to be packed', description: 'They are late after 5 pm.', onAction: () => {} },
          { key: 'payment_setup', count: true, label: 'Card payments are not set up', tone: 'danger', primary: true, action: 'Set up', onAction: () => {} },
          { key: 'reviews_to_answer', count: 2, onAction: () => {} },
        ]}
      />
    ),
  },
]
