import { base58 }             from '@scure/base'

import {
  describe,
  expect,
  it,
}                             from 'vitest'

import fixtures               from './base58.testdata.json'

describe('raw Byron Base58 codec compatibility', () => {

  it('preserves the old codec output including empty input and leading zero bytes', () => {

    for (const vector of fixtures.vectors) {

      const bytes             = Buffer.from(vector.dataHex, 'hex')

      expect(base58.encode(bytes)).toBe(vector.base58)
      expect(Buffer.from(base58.decode(vector.base58))).toEqual(bytes)
    }

    expect(base58.encode(Uint8Array.of(0, 0, 0, 1))).toBe('1112')
    expect(Buffer.from(base58.decode('1112')).toString('hex')).toBe('00000001')
  })

  it('rejects invalid alphabet characters and surrounding whitespace', () => {

    for (const input of ['0', 'O', 'I', 'l', ' 1112', '1112 ', '1\n12']) {

      expect(() => base58.decode(input)).toThrow()
    }
  })
})
