// The tests are named *-test.tsx, which the Vitest run of the repository does not pick up: React Native needs its own preset for Jest.
module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['<rootDir>/test/**/*-test.[jt]s?(x)'],
  // The pages of the example import the package by its name, and have their own copies of the rest.
  modulePathIgnorePatterns: ['<rootDir>/example/node_modules', '<rootDir>/dist'],
  moduleNameMapper: {
    '^@ispa-tech/element-react-native$': '<rootDir>/src/index.ts',
    '^(react|react-native|react-native-svg|react-native-safe-area-context)$': '<rootDir>/node_modules/$1',
  },
  transformIgnorePatterns: ['/node_modules/(?!(.pnpm|(jest-)?react-native|@react-native(-community)?)/)', '/node_modules/.pnpm/(?!(react-native|@react-native)[^/]*/)'],
}
