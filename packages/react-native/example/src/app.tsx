import { IButton, icons, IIcon, IspaProvider, IToaster, useIspaConfig } from '@ispa-tech/element-react-native'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState, type ReactNode } from 'react'
import { BackHandler, KeyboardAvoidingView, ScrollView, Text, useColorScheme, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { GalleryList } from './gallery'
import { pages } from './pages'

export function App() {
  const system = useColorScheme()
  const [dark, setDark] = useState(system === 'dark')
  const [page, setPage] = useState<string | null>(null)

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === null) return false
      setPage(null)
      return true
    })
    return () => back.remove()
  }, [page])

  return (
    <SafeAreaProvider>
      <IspaProvider colorScheme={dark ? 'dark' : 'light'}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        {page === null ? (
          <Page title="iSPA Element">
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                <IButton size="sm" variant={dark ? 'primary' : 'default'} selected={dark} onPress={() => setDark(!dark)}>
                  Dark
                </IButton>
              </View>
              {Object.keys(pages).map((name) => (
                <IButton key={name} block size="lg" trailing={<IIcon icon={icons.chevronRight} />} onPress={() => setPage(name)}>
                  {name}
                </IButton>
              ))}
            </View>
          </Page>
        ) : (
          <Page key={page} title={page} onBack={() => setPage(null)} fills={pages[page]!.some((entry) => entry.fills)}>
            <GalleryList entries={pages[page]!} />
          </Page>
        )}
        <IToaster />
      </IspaProvider>
    </SafeAreaProvider>
  )
}

function Page({ title, onBack, fills, children }: { title: string; onBack?: () => void; fills?: boolean; children: ReactNode }) {
  const { theme } = useIspaConfig()
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.colors.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 56, paddingStart: onBack ? 8 : 16, paddingEnd: 16 }}>
        {onBack && <IButton variant="ghost" shape="circle" accessibilityLabel="Back" onPress={onBack} icon={<IIcon icon={icons.chevronLeft} size={24} />} />}
        <Text accessibilityRole="header" style={{ flex: 1, fontSize: 22, fontWeight: '600', color: theme.colors.ink }}>
          {title}
        </Text>
      </View>
      {fills ? (
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom }}>{children}</View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 24 + insets.bottom }}>
          {children}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  )
}
