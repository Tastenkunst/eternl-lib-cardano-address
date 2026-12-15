import {
  type Credential,
  type Voter,
  createCredential,
  CREDENTIAL_TYPE,
  VOTER_TYPE,
}                             from '@eternl/cbor'
import {
  decodeBech32,
  decodeBech32Key,
  encodeBech32,
  PREFIX_BECH32,
}                             from '@eternl/tools/lib/bech32'
import {
  isHexString,
  toHexBuffer,
}                             from '@eternl/tools/lib/hex'

import { ErrorKeys }          from '../error'

const normalizeHash           = (
  keyHash:                    String
): string => {

  const normalized            = keyHash.toLowerCase()

  if (normalized.length !== 56 || !isHexString(normalized)) {

    throw new Error(`${ErrorKeys.INVALID_HEX}.${keyHash}`)
  }

  return normalized
}

export const getCredFromBech32Address = (
  bech32Id:                   string
): string => {

  const decoded               = decodeBech32(bech32Id)

  if (decoded.length > 56)    { return decoded.slice(-56) }

  return decoded
}

export const getPoolAddressFromKeyHash = (
  keyHash:                    string
): string => {

  return encodeBech32(PREFIX_BECH32.POOL, toHexBuffer(normalizeHash(keyHash)))
}

export const getDRepAddressFromKeyHash = (
  keyHash:                    string,
  isScript:                   boolean
): string => {

  return encodeBech32(PREFIX_BECH32.DREP, toHexBuffer(isScript ? `23${normalizeHash(keyHash)}` : `22${normalizeHash(keyHash)}`))
}

export const getCCColdAddressFromKeyHash = (
  keyHash:                    string,
  isScript:                   boolean
): string => {

  return encodeBech32(PREFIX_BECH32.CC_COLD, toHexBuffer(isScript ? `13${normalizeHash(keyHash)}` : `12${normalizeHash(keyHash)}`))
}

export const getCCHotAddressFromKeyHash = (
  keyHash:                    string,
  isScript:                   boolean = false
): string => {

  return encodeBech32(PREFIX_BECH32.CC_HOT, toHexBuffer(isScript ? `03${normalizeHash(keyHash)}` : `02${normalizeHash(keyHash)}`))
}

export const getCalidusAddressFromKeyHash = (
  keyHash:                    string
): string => {

  return encodeBech32(PREFIX_BECH32.CALIDUS, toHexBuffer(`a1${normalizeHash(keyHash)}`))
}

export const getVoterBech32   = (
  voter:                      Voter
) => {

  if (voter.type.eq(VOTER_TYPE.DREP_KEY_HASH)) {

    return encodeBech32(PREFIX_BECH32.DREP, toHexBuffer(`22${normalizeHash(voter.credential)}`))

  } else if (voter.type.eq(VOTER_TYPE.DREP_SCRIPT_HASH)) {

    return encodeBech32(PREFIX_BECH32.DREP_SCRIPT, toHexBuffer(`23${normalizeHash(voter.credential)}`))

  } else if (voter.type.eq(VOTER_TYPE.CONSTITUTIONAL_COMMITTEE_HOT_KEY_HASH)) {

    return encodeBech32(PREFIX_BECH32.CC_HOT, toHexBuffer(`02${normalizeHash(voter.credential)}`))

  } else if (voter.type.eq(VOTER_TYPE.CONSTITUTIONAL_COMMITTEE_HOT_SCRIPT_HASH)) {

    return encodeBech32(PREFIX_BECH32.CC_HOT, toHexBuffer(`03${normalizeHash(voter.credential)}`))

  } else if (voter.type.eq(VOTER_TYPE.STAKING_POOL_KEY_HASH)) {

    return encodeBech32(PREFIX_BECH32.POOL, toHexBuffer(normalizeHash(voter.credential)))
  }

  throw new Error(`${ErrorKeys.INVALID_VOTER_TYPE}.${voter.type}`)
}

export const isScriptDRep     = (
  drepCredHex:                string
): boolean => /^23[0-9a-f]{56}$/i.test(drepCredHex)

export const getDRepCredentialsFromAddress = (
  drepIdBech32?:              string | null
): Credential => {

  const invalid               = () => new Error(`${ErrorKeys.INVALID_DREP_ID}.${drepIdBech32}`)

  if (!drepIdBech32)          { throw invalid() }

  let decoded: ReturnType<typeof decodeBech32Key>

  try {

    decoded                   = decodeBech32Key(drepIdBech32, 128)

  } catch {

    throw invalid()
  }

  const { prefix, bytes }     = decoded
  const scriptPrefix          = prefix === PREFIX_BECH32.DREP_SCRIPT

  if (!scriptPrefix && prefix !== PREFIX_BECH32.DREP) { throw invalid() }

  // Legacy identifiers carry the role in the prefix. Tagged voters may retain drep_script.
  if (bytes.length === 28) {

    return createCredential(scriptPrefix ? CREDENTIAL_TYPE.SCRIPT : CREDENTIAL_TYPE.KEY, bytes.toString('hex'))
  }

  if (bytes.length !== 29 || (bytes[0] !== 0x22 && bytes[0] !== 0x23)) { throw invalid() }
  if (scriptPrefix && bytes[0] !== 0x23) { throw invalid() }

  return createCredential(bytes[0] === 0x23 ? CREDENTIAL_TYPE.SCRIPT : CREDENTIAL_TYPE.KEY, bytes.subarray(1).toString('hex'))
}
