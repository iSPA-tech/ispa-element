import { Children, type ReactNode } from 'react'
import { Text, type TextProps, type TextStyle } from 'react-native'

/** Whether a child is only text, which React Native draws nowhere but inside a `Text`. */
const isText = (children: ReactNode) => {
  const list = Children.toArray(children)
  return list.length > 0 && list.every((child) => typeof child === 'string' || typeof child === 'number')
}

/** What the app passed: text gets the style of the component, anything else is drawn as it is. */
export function Content({ children, style, ...rest }: Omit<TextProps, 'style'> & { style?: TextStyle }) {
  return isText(children) ? (
    <Text {...rest} style={style}>
      {children}
    </Text>
  ) : (
    <>{children}</>
  )
}
