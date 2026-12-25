'use client'

/*
 * What it does: Row of numbered steps that shows how far a person is in a process, with the finished, current and coming steps told apart.
 * Needs: @ispa-tech/element-css/steps.css and step.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/steps
 */
import { bemClasses, recipeValue, stepRecipe, stepsRecipe } from '@ispa-tech/element-core'
import type { HTMLAttributes, ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IStep {
  key?: string
  title?: ReactNode
  subTitle?: ReactNode
  description?: ReactNode
  /** `wait`, `process`, `finish` or `error`. Left out, it follows from `current`. */
  status?: string
}

export interface IStepsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  items?: IStep[]
  /** The zero based step being worked on. */
  current?: number
  /** `default` or `small`. */
  size?: string
  /** The status of the current step. */
  status?: string
}

export function ISteps({ items = [], current = 0, size, status = 'process', className, ...rest }: IStepsProps) {
  const { t } = useIspaConfig()
  const steps = bemClasses(stepsRecipe)
  return (
    <div {...rest} className={cx(steps.root, className)}>
      <ol role="list" className={steps.parts.list}>
        {items.map((item, i) => {
          const state = recipeValue(stepRecipe, 'status', item.status ?? (i < current ? 'finish' : i === current ? status : 'wait'))
          const { root, parts } = bemClasses(stepRecipe, { status: state, size })
          const spoken = state === 'finish' ? t('ispa.steps.finish', 'Completed') : state === 'error' ? t('ispa.steps.error', 'Error') : ''
          return (
            <li key={item.key ?? i} className={root} data-status={state} aria-current={state === 'process' || (i === current && state === 'error') ? 'step' : undefined}>
              <div className={parts.head}>
                <span className={parts.icon} data-part="icon">
                  {state === 'finish' || state === 'error' ? (
                    <svg className={parts.mark} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={state === 'finish' ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'} />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={parts.title} data-part="title-row">
                  {spoken && <span className={parts.status}>{spoken}</span>}
                  <span data-part="title">{item.title}</span>
                  {item.subTitle && (
                    <span className={parts.subtitle} data-part="subtitle">
                      {item.subTitle}
                    </span>
                  )}
                </span>
                <span className={parts.connector} aria-hidden="true" data-part="connector" />
              </div>
              <div className={parts.description} data-part="description">
                {item.description}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
