---
title: A form in several steps
summary: Each step is checked, going back keeps values, one submit.
en: [multi step form, wizard, stepper form, onboarding, form in steps]
vi: [form nhiều bước, biểu mẫu nhiều bước, trình hướng dẫn từng bước, đăng ký theo bước]
vue: [alert, button, form, form-item, input, radio-group, steps]
react: [alert, button, form-item, input, radio-group, steps]
no_blade: No Blade version was written: a Blade wizard keeps its steps in the session, which this example does not run.
group: Forms
---

## Dependencies

- Prop: `submit(values)`; it rejects when it fails.
- Vue: one `IForm` per step over one model. React: no form component, so each step has its own check.

## Behaviour

- Next checks only the fields of the step. Back checks nothing and keeps everything.
- Enter in a field is Next, and on the last step Create.
- One submit however often it is pressed; while it runs Back and Create wait. A failed submit stays on the last step.

## Accessibility

- A new step gets the focus on its heading, which says "Step 2 of 3". The steps bar marks the current step.
- A refused Next puts the focus on the first wrong field.

## Common mistakes

- One form with every rule: the first Next then fails on fields of later steps.
- Fields that keep their state inside the step: going back shows them empty.
- Leaving the focus on a Next button that now belongs to another step.
