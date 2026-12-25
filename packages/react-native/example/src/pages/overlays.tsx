import { IButton, icons, IDrawer, IIcon, ILightbox, IInput, IModal, IPopconfirm, IPopover, ITooltip, toast } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { Row, type GalleryEntry } from '../gallery'

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

// The pictures are drawn here, so that the example needs no network.
const SUNRISE = 'data:image/png;base64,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'
const DUSK = 'data:image/png;base64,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'
const GREEN = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAEsBAMAAAAfmfjxAAAAMFBMVEU4fVximo+/2/4WZTT/9+1IiG8ibkJVkYAtdlCGs7qcw9T08vFxpaKx0e3g6vbR4/krjzHrAAAACXBIWXMAAAsTAAALEwEAmpwYAAAGzElEQVR42u3cvWsbSRQA8AdHfCozhVkOXJk0cZBdDOQPCOoMjlIYtQGDcekUQu2BQah1aeMrLp2N3QR3gQOVPlyps/A1xt0VAZM63MrosCXt7MzszHszO3mvcOnsz+9jZ3Z2A6uJBDCEIQxhCEMYwhCGMIQhDGEIQxjCEIYwhCEMYQhDGMIQhjCEIQxhCEMYwhCGMIQhDGEIQxjCEIYwhCEMYQhDGMIQhjCEIRTx49+vrdbXv77VHPLjsjWNzW81hmzct57F1kNdIeuXrZnYvKsnZN5RTRIesrHgyCUPNYQUOHJJ/SDfW4Xxvm6Q9ZYi7moGuVRBNusFedNSxpc6QTYu1RDLyQWxJsQ2JRBnh9h3CUSbEMuUBIXcl0O26gLZaGnioSaQVzrIu5pALnWQzXpAtJVlVVsQ7cyynFsQ7cyynFsQcYtYNQnEt4CvtpiHmFvEpkkgtq1h1Y0ixNzrNt0eDtIyivghG2aQh+gh62aQu+ghb8wgX6KHvDKDvIse8t0M8j56yL0ZZIshES0ZrZaNDGGI1QrFfI3CEIakBuGpxRBeovwkkGSW8clsrJLZ6ibz8CGZx0HJPKBL55FpMg+xkzlWSOagJ5mjt3QOQ5M5nk7mhYFkXuFI56WaZF5zSubFs3ReBUzm5cx0XpdN5gXmZF4pT+cl/3Q+u0jmQ5h0Pk1K52OxZD7fS+eDynQ+cV1N5qPjhD4DX+X/YYAhDGEIQxjCEIY8xetEIM1hJcg/47PTo2mcnV2MwkNuhS2keXZ0MhRzsXJ1HFazJuwg49NroYzr44tgkEMbyPh0KDSxEshyK8wh4xNhFFfHQQrLENLUJ+N5Wkb0hWUEsWI8Bi3lVphBrBnElDVhBBlXYTwWGGlh6SDNE1E5Vi4IC0sDuRkKl/iboL5eCz2keSgcAz8pzaEe4pgOmqT8KXSQ5rnwEiufKRpEDVk7FL7iGH3ylkDGQ+EvrkboDaKCnAqv8dtn1DuIGnIuPMfKHxiO2csEhKlL0yg3ohyC4sjnMNqdUAFZGwqc8NzyC9cJRI685UeYjjkIosOrpKD+gczhUVLUx0Dn8LZeKZxHQOjwJCmeq0DpyCUjJMcThMThISeq+xwULcAilijv14B6P/e+8FLXDRQsJLGj+sKrZHsBOOtdnOXKTcnvhLkdI01U2qGU775BA42nvDS7b5jd+cabFN2uFegGr0tS9A9DgHZgzSbF9Pld0+AhApyLgHFlRDE6DwARNrQU09OZ0JDJYd3IxyFTeEi+aDm6UByFW5xqxAApOqlvjk/tzmYigUw1j29S5D+u7W8JMUFcYjkRSNauBMl6ve3/o9vrRQDZB2tIToCF2N4Oq8nADpJtt0EZLzqfgkHaNpCsW6KYRiDLSzCHGCimeQlTWIaQLlgEeVraphArBj3lJZhBrBmPFOrC0kJ6bagWHdrC0kCyqoxJ23+iuhXqIV1wig7JGksPcUnHNCkfqBqkDNIFD/ErUYOUQPbBS+B2yjLoIO5lRdEpGeggy+AxXpA4AK098MurrYPsg+/4gHoHUUHa4D86uI1eBMkwHAiShTamcXhv+QzKIRmghdeWL7hOKodXSVHdkDl8Sorqn87hT1LYx4QOX5LieUTp8CNRzFVShw+J6v6Aff/wLFFfJ+K6BGHhVfL3Jne4LFfKthdI612U5Urp9gJh/4HVKOVl43s/iFZeunFENngdk6KtGrrB65IUg4sUoRx5Unre0pHHPgQMs/rqQg1CTzE7K1uKgNIpPbg0/C07lf7txmDQ353GYDBwtigOtzPzw5kDaf2PDnZ35ULkHldLpzd/nm8xhRpSWiJ2pDLe7v3unJnJmxTd/IftJN2xgTT6JYppuFsqRV+aQwZ6xTQv9I6GNIb0pUWQp2XHFGLFoKf8Is0g1oxHCnFh6SGmvRGOsmMCaVRlTNqepr4OpAGkL52CIilLUg9xSQdVUp6uES0dNEk5kFrIgfQSuEl59sdGKyuKpDSkDtKQHuMtfoOoIH3pNbDKa6ZqENvjWXzEbfRiiMf2QG2UubKhcSBIlmQ5BMnhveUXxhHmuEJs+cW/N5nDq6SgbugcPiUF9U/o8Ccp6mNKhy9J4TwidfiRFM9V/LnrW6K4TmKHs0R5nRonRnzEcEh6h8tyZUn9S7HWuyjLlbLtBcb+A6tRSstGk7CIykszjqhuIM5J0VUN4eB1SYr+IokH1mxSBr7SMYEcyIBhVl9Gswhk2NBT+mYlExqiOaxrGN8ZwkMmp9sDxXG+Rf9GAZlY9gZziF27KRQLZPrewe7e3l7+s8IkjQriEgxhCEMYwhCGMIQhDGHIzwP5D3Sb+6sfhuXwAAAAAElFTkSuQmCC'

function Rename() {
  const [open, setOpen] = useState(false)
  return (
    <Row>
      <IButton variant="primary" onPress={() => setOpen(true)}>
        Rename
      </IButton>
      <IModal open={open} onClose={() => setOpen(false)} title="Rename the product" okText="Save" onOk={() => wait(1200).then(() => setOpen(false))}>
        <IInput label="Product name" defaultValue="Linen shirt, sand" />
      </IModal>
    </Row>
  )
}

const drawers = [
  { placement: 'bottom', name: 'Delivery', text: 'Orders placed before 14:00 leave the same day. On Saturdays they leave on Monday.' },
  { placement: 'right', name: 'Order details', text: 'Order 2041 was placed by Maria Lopez on Friday. Three items are packed, one is on its way.' },
  { placement: 'top', name: 'Notices', text: 'The price list was published this morning.' },
] as const

function Drawers() {
  const [open, setOpen] = useState<string | null>(null)
  const close = () => setOpen(null)
  return (
    <Row>
      {drawers.map(({ placement, name, text }) => (
        <View key={name}>
          <IButton onPress={() => setOpen(name)}>{name}</IButton>
          <IDrawer
            open={open === name}
            onClose={close}
            placement={placement}
            title={name}
            footer={
              <IButton block variant="primary" onPress={close}>
                Done
              </IButton>
            }
          >
            {text}
          </IDrawer>
        </View>
      ))}
    </Row>
  )
}

function Messages() {
  return (
    <Row>
      <IButton onPress={() => toast.success('Order saved')}>Saved</IButton>
      <IButton onPress={() => toast.error('The payment could not be taken', 8)}>Error</IButton>
      <IButton onPress={() => toast.info({ content: 'Product archived', action: { label: 'Undo', onClick: () => {} } })}>With undo</IButton>
      <IButton onPress={() => toast.promise(wait(2000).then(() => 24), { loading: 'Importing products', success: (count) => `${count} products imported`, error: 'The import failed' })}>
        Import
      </IButton>
    </Row>
  )
}

export const entries: GalleryEntry[] = [
  { name: 'Modal with a form', render: () => <Rename /> },
  { name: 'Drawer from the bottom and from the side', render: () => <Drawers /> },
  {
    name: 'Popover',
    render: () => (
      <IPopover title="Delivery" placement="bottomStart" content="Orders placed before 14:00 leave the same day.">
        <IButton>When is it sent?</IButton>
      </IPopover>
    ),
  },
  {
    name: 'Tooltip: hold the button',
    render: () => (
      <ITooltip title="Copy the link to this order">
        <IButton shape="flat" accessibilityLabel="Copy link" icon={<IIcon icon={icons.copy} />} />
      </ITooltip>
    ),
  },
  {
    name: 'Popconfirm',
    render: () => (
      <IPopconfirm title="Remove this item?" description="It leaves the basket. You can add it again." okText="Remove" danger onConfirm={() => wait(1200)}>
        <IButton variant="danger">Remove item</IButton>
      </IPopconfirm>
    ),
  },
  {
    name: 'Lightbox',
    render: () => (
      <ILightbox
        items={[
          { src: SUNRISE, alt: 'Hills at sunrise', caption: 'The linen field in June' },
          { src: DUSK, alt: 'Hills at dusk', caption: 'The dye works' },
          { src: GREEN, alt: 'Green hills' },
        ]}
      />
    ),
  },
  { name: 'Toasts', render: () => <Messages /> },
]
