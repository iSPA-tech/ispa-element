import { qrMatrix, qrPath, type QrLevel } from '@ispa-tech/element-core/qr'
import { memo, useMemo, type ReactElement } from 'react'
import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { useIspaConfig } from '../config'
import { createTheme, textStyle } from '../theme/theme'
import { lightColors } from '../theme/tokens.g'

export interface IQrCodeProps {
  /** The text or link to encode. */
  value: string
  /** The side, with the quiet zone around the code. A narrower parent makes it smaller. */
  size?: number
  /** Forced to `H` with an `icon`, which hides the middle of the code. */
  ecc?: QrLevel
  /** Drawn in the middle on a white square, a fifth of the width: the address of an image, or an element of your own. */
  icon?: string | ReactElement
  /** The name of the image for a screen reader. */
  label?: string
  /** The colour of the dark squares. */
  color?: 'ink' | 'primary'
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * A QR code for a link or a short text, dark on white in light and dark mode alike, so that a camera reads it.
 *
 * Contract: packages/contracts/components/qr-code.md
 */
export const IQrCode = memo(function IQrCode({ value, size = 160, ecc = 'M', icon, label, color = 'ink', style, testID }: IQrCodeProps) {
  const { theme, t } = useIspaConfig()
  const level = icon ? 'H' : ecc
  const code = useMemo(() => {
    const matrix = qrMatrix(value, level)
    return matrix ? qrPath(matrix) : null
  }, [value, level])
  // The squares are always those of the light theme: a phone reads dark on light best.
  const dark = color === 'primary' ? createTheme(false, { primary: theme.colors.primary }).colors.primaryInk : lightColors.ink
  const box: ViewStyle = { width: size, maxWidth: '100%', aspectRatio: 1, borderRadius: theme.radius, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }

  if (!code) {
    return (
      <View testID={testID} style={[box, { padding: 12, borderWidth: 1, borderColor: theme.colors.borderStrong }, style]}>
        <Text style={[textStyle(theme, 14, { color: 'inkMuted' }), { textAlign: 'center' }]}>{t('ispa.qr-code.error', 'This text is too long for a QR code')}</Text>
      </View>
    )
  }
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label || t('ispa.qr-code.label', 'QR code')}
      accessibilityValue={{ text: value }}
      style={[box, { overflow: 'hidden', backgroundColor: '#ffffff' }, style]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${code.size} ${code.size}`} style={{ position: 'absolute' }}>
        <Rect width={code.size} height={code.size} fill="#ffffff" />
        <Path d={code.d} fill={dark} />
      </Svg>
      {icon ? (
        <View style={{ width: '20%', height: '20%', padding: 2, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
          {typeof icon === 'string' ? <Image source={{ uri: icon }} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : icon}
        </View>
      ) : null}
    </View>
  )
})
