import { registerRootComponent } from 'expo'
import { App } from './src/app'
import { Shots, shotServer } from './src/shots'

registerRootComponent(shotServer ? Shots : App)
