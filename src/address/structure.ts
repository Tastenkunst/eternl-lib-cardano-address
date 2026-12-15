import {
  type Address,
  type Credential,
  type PointerAddress,
  ADDRESS_KIND,
  ADDRESS_TYPE,
  CREDENTIAL_TYPE,
  decodeByronAddressNetwork,
  encodeAddress,
  encodeVariableInt,
}                             from '@eternl/cbor'
import { isHexString }        from '@eternl/tools/lib/hex'

const matchesCredential       = (cred: Credential, script: boolean): boolean => {

  const hash                  = cred.hash

  return cred.type.eq(script ? CREDENTIAL_TYPE.SCRIPT : CREDENTIAL_TYPE.KEY)
    && (Buffer.isBuffer(hash) ? hash.length === 28 : hash.length === 56 && isHexString(hash))
}

const matchesPointer          = (address: PointerAddress): boolean => {

  const pointer               = address.stakePointer

  for (const [field, raw] of [
    [pointer.slot, pointer.slotRaw],
    [pointer.txIndex, pointer.txIndexRaw],
    [pointer.certIndex, pointer.certIndexRaw]
  ] as const) {

    const value               = field.toNumber()

    if (!Number.isSafeInteger(value) || value < 0) { return false }
    if (raw !== undefined && raw.toString() !== encodeVariableInt(field).toString('hex')) { return false }
  }

  return true
}

// Check the fields that the encoder will use, including any cached wire bytes.
export const isDecodedAddress = (address: Address): boolean => {

  try {

    const { addressType, kind, networkId, bytes } = address

    if (bytes !== undefined && !Buffer.isBuffer(bytes)) { return false }

    if (kind === ADDRESS_KIND.BYRON) {

      if (addressType !== ADDRESS_TYPE.BYRON || !isHexString(address.hex)) { return false }

      const encoded           = encodeAddress(address)

      decodeByronAddressNetwork(encoded)

      // Old persisted Byron objects may have a stale network tag.
      return bytes === undefined || encoded.equals(bytes)
    }

    if (networkId !== 0 && networkId !== 1) { return false }
    if (!Number.isInteger(addressType)) { return false }
    if ('additionalBytes' in address && address.additionalBytes !== undefined && !isHexString(address.additionalBytes)) { return false }

    switch (kind) {

      case ADDRESS_KIND.BASE:
        if (addressType < ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_KEY || addressType > ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_SCRIPT) { return false }
        if (!matchesCredential(address.paymentCred, (addressType & 1) !== 0)) { return false }
        if (!matchesCredential(address.stakeCred, (addressType & 2) !== 0)) { return false }
        break

      case ADDRESS_KIND.ENTERPRISE:
        if (addressType !== ADDRESS_TYPE.ENTERPRISE_KEY && addressType !== ADDRESS_TYPE.ENTERPRISE_SCRIPT) { return false }
        if (!matchesCredential(address.paymentCred, addressType === ADDRESS_TYPE.ENTERPRISE_SCRIPT)) { return false }
        break

      case ADDRESS_KIND.REWARD:
        if (addressType !== ADDRESS_TYPE.REWARD_KEY && addressType !== ADDRESS_TYPE.REWARD_SCRIPT) { return false }
        if (!matchesCredential(address.stakeCred, addressType === ADDRESS_TYPE.REWARD_SCRIPT)) { return false }
        break

      case ADDRESS_KIND.POINTER:
        if (addressType !== ADDRESS_TYPE.POINTER_KEY && addressType !== ADDRESS_TYPE.POINTER_SCRIPT) { return false }
        if (!matchesCredential(address.paymentCred, addressType === ADDRESS_TYPE.POINTER_SCRIPT) || !matchesPointer(address)) { return false }
        break

      default: return false
    }

    return bytes === undefined || encodeAddress(address).equals(bytes)

  } catch {

    return false
  }
}
