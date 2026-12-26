import '@ispa-tech/element-css/form-item.css'
import '@ispa-tech/element-css/input.css'
import { IFormItem, IInput } from '@ispa-tech/element-react'

export default function FormItemBasic() {
  return (
    <div className="max-w-xl p-6">
      <h2 className="mb-4 text-sm font-semibold">Item states</h2>
      <form>
        <IFormItem data-gate-target label="Success" status="success">
          <IInput name="a" defaultValue="Paris" />
        </IFormItem>
        <IFormItem data-gate-target label="Warning" status="warning" help="This name is close to another parish.">
          <IInput name="b" />
        </IFormItem>
        <IFormItem data-gate-target label="Error" required error="Enter the city">
          <IInput name="c" />
        </IFormItem>
        <IFormItem data-gate-target label="With extra" extra="Shown under the field.">
          <IInput name="d" defaultValue="Checking" />
        </IFormItem>
      </form>
    </div>
  )
}
