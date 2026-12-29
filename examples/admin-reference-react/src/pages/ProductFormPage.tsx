import { IBreadcrumb, ICard } from '@ispa-tech/element-react'
import { useNavigate, useParams } from 'react-router'
import { useNotify } from '../components/notify'
import { ProductForm } from '../components/ProductForm'
import { useTitle } from '../use-title'

export function ProductFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const notify = useNotify()
  const title = id ? 'Edit product' : 'New product'
  useTitle(title)
  const back = () => void navigate('/products')

  return (
    <>
      <IBreadcrumb items={[{ label: 'Products', onClick: back }, { label: title }]} />
      <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
      <ICard className="mt-6 max-w-3xl">
        <ProductForm
          productId={id ?? null}
          name="page"
          onSaved={() => {
            notify(id ? 'Product saved' : 'Product created')
            back()
          }}
          onCancel={back}
        />
      </ICard>
    </>
  )
}
