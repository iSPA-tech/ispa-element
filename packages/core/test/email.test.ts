import { describe, expect, it } from 'vitest'
import { DEFAULT_EMAIL_DOMAINS, suggestEmailDomain } from '../src/email.ts'

describe('suggestEmailDomain', () => {
  it('suggests nothing for a correct address of a known domain', () => {
    expect(suggestEmailDomain('name@gmail.com')).toBeNull()
    expect(suggestEmailDomain('name@yahoo.com.vn')).toBeNull()
    expect(suggestEmailDomain('Name@GMAIL.COM')).toBeNull()
  })

  it('suggests nothing for a domain that is not near any listed domain', () => {
    expect(suggestEmailDomain('name@company.vn')).toBeNull()
    expect(suggestEmailDomain('name@example.org')).toBeNull()
    expect(suggestEmailDomain('name@a.b')).toBeNull()
  })

  it('suggests the listed domain for a typo, keeping the part before the @', () => {
    expect(suggestEmailDomain('name@gmial.com')).toBe('name@gmail.com')
    expect(suggestEmailDomain('name@gmal.com')).toBe('name@gmail.com')
    expect(suggestEmailDomain('name@gmaill.com')).toBe('name@gmail.com')
    expect(suggestEmailDomain('first.last+tag@hotmial.com')).toBe('first.last+tag@hotmail.com')
    expect(suggestEmailDomain('Name@Gmial.com')).toBe('Name@gmail.com')
    expect(suggestEmailDomain('nguyễn.văn@outlok.com')).toBe('nguyễn.văn@outlook.com')
  })

  it('allows a distance of two, not three', () => {
    expect(suggestEmailDomain('a@gmailcom')).toBe('a@gmail.com')
    expect(suggestEmailDomain('a@gmaiil.cm')).toBe('a@gmail.com')
    expect(suggestEmailDomain('a@gmxxxl.com')).toBeNull()
  })

  it('counts a swap of two letters as one edit', () => {
    expect(suggestEmailDomain('a@iclodu.com')).toBe('a@icloud.com')
    expect(suggestEmailDomain('a@icloud.cmo')).toBe('a@icloud.com')
  })

  it('picks the nearest domain, and the first one in the list on a tie', () => {
    expect(suggestEmailDomain('a@yahoo.co')).toBe('a@yahoo.com')
    expect(suggestEmailDomain('a@yaho.com.vn')).toBe('a@yahoo.com.vn')
    expect(suggestEmailDomain('a@aa.com', ['ab.com', 'ac.com'])).toBe('a@ab.com')
  })

  it('suggests nothing for an empty value, a value without an @, or one that is not finished', () => {
    expect(suggestEmailDomain('')).toBeNull()
    expect(suggestEmailDomain('   ')).toBeNull()
    expect(suggestEmailDomain('name')).toBeNull()
    expect(suggestEmailDomain('name.gmail.com')).toBeNull()
    expect(suggestEmailDomain('name@')).toBeNull()
    expect(suggestEmailDomain('@gmial.com')).toBeNull()
    expect(suggestEmailDomain('@')).toBeNull()
  })

  it('looks at the last @ and ignores spaces around the value', () => {
    expect(suggestEmailDomain('  name@gmial.com  ')).toBe('name@gmail.com')
    expect(suggestEmailDomain('"a@b"@gmial.com')).toBe('"a@b"@gmail.com')
  })

  it('takes its own list of domains instead of the default one', () => {
    expect(suggestEmailDomain('name@gmial.com', ['company.vn'])).toBeNull()
    expect(suggestEmailDomain('name@compny.vn', ['company.vn'])).toBe('name@company.vn')
    expect(suggestEmailDomain('name@compny.vn', [])).toBeNull()
  })

  it('has the default list of mail providers', () => {
    expect(DEFAULT_EMAIL_DOMAINS).toEqual(['gmail.com', 'yahoo.com', 'yahoo.com.vn', 'outlook.com', 'hotmail.com', 'icloud.com', 'live.com'])
  })

  it('never throws for odd input', () => {
    for (const value of ['@@', 'a@@b', 'a@b@', ' @ ', 'a@\u0000', 'x'.repeat(5000) + '@' + 'y'.repeat(5000)]) expect(() => suggestEmailDomain(value)).not.toThrow()
  })
})
