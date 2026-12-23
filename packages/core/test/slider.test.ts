import { describe, expect, it } from 'vitest'
import { ratioOf, sliderKey, snapToStep, valueAtRatio } from '../src/index.ts'

describe('slider', () => {
  it('snapToStep clamps and rounds to the step from the minimum', () => {
    expect(snapToStep(7, 0, 100, 5)).toBe(5)
    expect(snapToStep(8, 0, 100, 5)).toBe(10)
    expect(snapToStep(-3, 0, 100, 5)).toBe(0)
    expect(snapToStep(130, 0, 100, 5)).toBe(100)
    expect(snapToStep(3.2, 1, 5, 1)).toBe(3)
    // Steps count from the minimum: 2, 4, 6.
    expect(snapToStep(5, 2, 8, 2)).toBe(6)
    // The last value is the maximum even when the step does not reach it.
    expect(snapToStep(9.9, 0, 10, 3)).toBe(10)
  })

  it('keeps the decimals of the step without floating point noise', () => {
    expect(snapToStep(0.30000000000000004, 0, 1, 0.1)).toBe(0.3)
    expect(snapToStep(0.7, 0, 1, 0.1)).toBe(0.7)
  })

  it('a step the engine writes with an exponent keeps its decimals', () => {
    expect(snapToStep(0.00000035, 0, 1, 1e-7)).toBe(4e-7)
  })

  it('an arrow from a value between two steps goes to the nearest step on its side', () => {
    expect(sliderKey('ArrowLeft', 100, 0, 100, 30)).toBe(90)
    expect(sliderKey('ArrowRight', 90, 0, 100, 30)).toBe(100)
    expect(sliderKey('ArrowRight', 45, 0, 100, 30)).toBe(60)
    expect(sliderKey('ArrowLeft', 0.3, 0, 1, 0.1)).toBe(0.2)
    expect(sliderKey('ArrowRight', 0.7, 0, 1, 0.1)).toBe(0.8)
  })

  it('ratioOf and valueAtRatio go both ways', () => {
    expect(ratioOf(25, 0, 100)).toBe(0.25)
    expect(ratioOf(3, 1, 5)).toBe(0.5)
    expect(ratioOf(50, 10, 10)).toBe(0)
    expect(valueAtRatio(0.5, 1, 5, 1)).toBe(3)
    expect(valueAtRatio(1.4, 0, 100, 1)).toBe(100)
    expect(valueAtRatio(-1, 0, 100, 1)).toBe(0)
  })

  it('sliderKey gives the value a key moves to', () => {
    expect(sliderKey('ArrowRight', 50, 0, 100, 5)).toBe(55)
    expect(sliderKey('ArrowUp', 50, 0, 100, 5)).toBe(55)
    expect(sliderKey('ArrowLeft', 50, 0, 100, 5)).toBe(45)
    expect(sliderKey('ArrowDown', 0, 0, 100, 5)).toBe(0)
    expect(sliderKey('PageUp', 50, 0, 100, 1)).toBe(60) // a tenth of the range
    expect(sliderKey('PageDown', 50, 0, 100, 1)).toBe(40)
    expect(sliderKey('PageUp', 3, 1, 5, 1)).toBe(4) // never less than a step
    expect(sliderKey('Home', 50, 0, 100, 1)).toBe(0)
    expect(sliderKey('End', 50, 0, 100, 1)).toBe(100)
    expect(sliderKey('x', 50, 0, 100, 1)).toBeNull()
  })
})
