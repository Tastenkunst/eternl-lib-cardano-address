import {
  encodeNativeScriptHash,
}                             from '@eternl/cbor'
import { type CborHex }       from '@eternl/primitives'
import {
  byteaToHex,
  isHexString,
}                             from '@eternl/tools/lib/hex'

import { ErrorKeys }          from '../error'

export const getNativeScriptCredFromHex = (
  scriptHex:                  CborHex
): string => {

  const normalized            = byteaToHex(scriptHex)

  if (!normalized || !isHexString(normalized)) { throw new Error(`${ErrorKeys.INVALID_HEX}.${scriptHex}`) }

  return encodeNativeScriptHash(normalized)
}
