import { isScriptCredential } from '@eternl/cbor'
import { type Address }       from '@eternl/cbor/decode/types'
import { ADDRESS_KIND }       from '@eternl/cbor/encode/types'
import { type NetworkId }     from '@eternl/network-id/address'

import {
  type MaybeAddress,
  isAddressOnNetwork,
  toAddress,
}                             from './parse'

const byKind                  = <K extends Address['kind']>(kind: K) => {

  // Decoding an encoded value does not change the type of the original input.
  function matches(value: Address | null | undefined, networkId: NetworkId): value is Extract<Address, { kind: K }>
  function matches(value: MaybeAddress, networkId: NetworkId): boolean
  function matches(value: MaybeAddress, networkId: NetworkId): boolean {

    const address             = toAddress(value)

    return address?.kind === kind && isAddressOnNetwork(address, networkId)
  }

  return matches
}

export const isBaseAddress    = byKind(ADDRESS_KIND.BASE)
export const isEnterpriseAddress = byKind(ADDRESS_KIND.ENTERPRISE)
export const isRewardAddress  = byKind(ADDRESS_KIND.REWARD)
export const isPointerAddress = byKind(ADDRESS_KIND.POINTER)
export const isByronAddress   = byKind(ADDRESS_KIND.BYRON)

export const isValidSendAddress = (
  maybeAddress:               MaybeAddress,
  networkId:                  NetworkId
): boolean => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return false }

  return address.kind !== ADDRESS_KIND.REWARD && isAddressOnNetwork(address, networkId)
}

export const isValidAddress   = (
  maybeAddress:               MaybeAddress,
  networkId:                  NetworkId
): boolean => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return false }

  return isAddressOnNetwork(address, networkId)
}

export const isScriptAddress  = (
  maybeAddress:               MaybeAddress
): boolean => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return false }

  if (address.kind === ADDRESS_KIND.BYRON) { return false }

  if ('paymentCred' in address && isScriptCredential(address.paymentCred)) {

    return true
  }

  if ('stakeCred'   in address && isScriptCredential(address.stakeCred)) {

    return true
  }

  return false
}

export const isPaymentScriptAddress = (
  maybeAddress:               MaybeAddress
): boolean => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return false }

  if (address.kind === ADDRESS_KIND.BYRON) { return false }
  if (!('paymentCred' in address))         { return false }

  return isScriptCredential(address.paymentCred)
}

export const isStakeScriptAddress = (
  maybeAddress:               MaybeAddress
): boolean => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return false }

  if (address.kind === ADDRESS_KIND.BYRON) { return false }
  if (!('stakeCred'   in address))         { return false }

  return isScriptCredential(address.stakeCred)
}
