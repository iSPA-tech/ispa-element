<script lang="ts">
  import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-svelte'
</script>

<IForm>
  <IFormItem label="Name" for="name" required>
    <IInput id="name" name="name" required />
  </IFormItem>
  <IButton type="submit" variant="primary">Save</IButton>
</IForm>
