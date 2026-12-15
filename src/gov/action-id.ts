import { type GovActionIdHash } from '@eternl/cbor'
import {
  decodeBech32Key,
  encodeBech32,
  PREFIX_BECH32,
}                             from '@eternl/tools/lib/bech32'
import {
  isHexString,
  isTxHash,
  toHexBuffer,
}                             from '@eternl/tools/lib/hex'

import { ErrorKeys }          from '../error'
import { type GovActionRef }  from '../types'

// The index occupies the shortest whole-byte suffix, including one byte for zero.
const isActionPayload         = (bytes: Buffer): boolean =>
  bytes.length === 33 || (bytes.length === 34 && bytes[32] !== 0)

export const getGovProposalIdFromHex = (
  govActionId:                GovActionIdHash
): string => {

  if (!isHexString(govActionId)) { throw new Error(ErrorKeys.INVALID_GOV_ACTION_ID) }

  const bytes                 = toHexBuffer(govActionId.toString())

  if (!isActionPayload(bytes)) { throw new Error(ErrorKeys.INVALID_GOV_ACTION_ID) }

  return encodeBech32(PREFIX_BECH32.GOV_ACTION, bytes)
}

export const getGovProposalId = (
  txHash:                     string,
  index:                      number
): string => {

  if (!isTxHash(txHash) || !Number.isInteger(index) || index < 0 || index > 0xffff) {

    throw new Error(ErrorKeys.INVALID_GOV_ACTION_ID)
  }

  const suffix                = index.toString(16).padStart(index < 0x100 ? 2 : 4, '0')

  return getGovProposalIdFromHex(txHash + suffix)
}

export const getGovActionIdProposalHash = (
  govActionId?:               GovActionIdHash
): GovActionRef | null => {

  if (!govActionId)           { return null }

  try {

    const { prefix, bytes }   = decodeBech32Key(govActionId, 128)

    if (prefix !== PREFIX_BECH32.GOV_ACTION || !isActionPayload(bytes)) { return null }

    return {
      txHash:                 bytes.subarray(0, 32).toString('hex'),
      index:                  bytes.readUIntBE(32, bytes.length - 32)
    }

  } catch {

    return null
  }
}
