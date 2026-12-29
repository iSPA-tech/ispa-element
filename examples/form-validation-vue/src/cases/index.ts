import FormRuleCase from './form-rule.vue'
import RequiredNumberCase from './required-number.vue'
import RequiredBooleanCase from './required-boolean.vue'
import DateRulesCase from './date.vue'
import CustomSyncCase from './custom-sync.vue'
import CustomAsyncCase from './custom-async.vue'
import CrossFieldCase from './cross-field.vue'
import ServerSideCase from './server-side.vue'
import OutOfDateCase from './out-of-date.vue'
import MultipleErrorsCase from './multiple-errors.vue'

export const CASES = [
  { id: 'form-rule', title: 'FormRule', view: FormRuleCase },
  { id: 'required-number', title: 'Required number', view: RequiredNumberCase },
  { id: 'required-boolean', title: 'Required boolean', view: RequiredBooleanCase },
  { id: 'date', title: 'Date', view: DateRulesCase },
  { id: 'custom-sync', title: 'Custom synchronous validator', view: CustomSyncCase },
  { id: 'custom-async', title: 'Custom asynchronous validator', view: CustomAsyncCase },
  { id: 'cross-field', title: 'Cross-field validation', view: CrossFieldCase },
  { id: 'server-side', title: 'Server-side validation', view: ServerSideCase },
  { id: 'out-of-date', title: 'Handling outOfDate', view: OutOfDateCase },
  { id: 'multiple-errors', title: 'Multiple validation errors', view: MultipleErrorsCase },
]
