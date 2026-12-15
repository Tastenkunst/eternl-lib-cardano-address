import { expect, it }         from 'vitest'

import { encodeNativeScriptHash } from '@eternl/cbor'

import { getNativeScriptCredFromHex } from './native-script-cred'

it('requires non-empty, whole-byte native script hex and delegates hashing', () => {

  const script                = '8200581c' + 'ab'.repeat(28)

  expect(getNativeScriptCredFromHex(script)).toBe(encodeNativeScriptHash(script))

  for (const invalid of ['', 'a', 'zz']) {

    expect(() => getNativeScriptCredFromHex(invalid)).toThrow('invalidHex')
  }
})
