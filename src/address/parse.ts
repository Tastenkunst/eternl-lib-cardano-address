import { base58 }             from '@scure/base'

import {
  type Address,
  type BaseAddress,
  type ByronAddress,
  type CborHexString,
  type Credential,
  type EnterpriseAddress,
  type PointerAddress,
  type RewardAddress,
  ADDRESS_KIND,
  decodeAddress,
  decodeByronAddressNetwork,
  encodeAddress,
  encodeHashNoNull,
}                             from '@eternl/cbor'
import {
  type NetworkId,
  getNetworkId,
  getNetworkMagic,
  NETWORK_ID,
  networkAddressPrefix,
  networkStakeAddressPrefix,
}                             from '@eternl/network-id/address'
import {
  type AddressBase58,
  type AddressBech32,
  type AddressString,
  type CborHex,
}                             from '@eternl/primitives'
import {
  decodeBech32Key,
  encodeBech32,
}                             from '@eternl/tools/lib/bech32'
import {
  byteaToHex,
  isHexString,
  toHexBuffer,
}                             from '@eternl/tools/lib/hex'

import { isDecodedAddress }   from './structure'

export type MaybeAddressBech32 = AddressBech32 | AddressBase58    | CborHexString | CborHex | null | undefined
export type MaybeAddress       = Address | AddressString | Buffer | CborHexString | CborHex | null | undefined

export const getAddressFromBuffer = (
  maybeAddrBuffer:            Buffer
): Address | null => {

  try {

    // Failing to decode the address will be caught and null will be returned.
    return decodeAddress(maybeAddrBuffer)

  } catch (_err: any) {}

  return null
}

export const getAddressFromString = (
  maybeAddrBech32:            MaybeAddressBech32
): Address | null => {

  if (!maybeAddrBech32)       { return null }

  try {

    const normalizedAddress   = byteaToHex(maybeAddrBech32.toString().trim())

    if (normalizedAddress.length === 0) { return null }

    if (isHexString(normalizedAddress)) { return getAddressFromBuffer(toHexBuffer(normalizedAddress)) }

    // No hex, could be bech32 or base58, try bech32 first

    try {

      const { prefix, bytes } = decodeBech32Key(normalizedAddress, 128)
      const address           = getAddressFromBuffer(bytes)

      if (!address || address.kind === ADDRESS_KIND.BYRON) { return null }

      const expected          = getAddressPrefix(address)

      return prefix === expected ? address : null

    } catch (_err: any) { }

    // No bech32, try base58

    return getByronAddress(normalizedAddress.toString())

  } catch (_err: any) {}

  return null
}

export const getByronAddress  = (
  addrBase58:                 AddressBase58
): ByronAddress | null => {

  try {

    const addressBytes        = Buffer.from(base58.decode(addrBase58))

    if (base58.encode(addressBytes) !== addrBase58) {

      return null
    }

    const address             = getAddressFromBuffer(addressBytes)

    if (!address || address.kind !== ADDRESS_KIND.BYRON) {

      return null
    }

    return address

  } catch (_err: any) {}

  return null
}

export const isAddressOnNetwork = (
  address:                    Address,
  networkId:                  NetworkId
): boolean => {

  if (!isDecodedAddress(address)) { return false }
  if ('additionalBytes' in address && address.additionalBytes) { return false }

  const decodedNetworkId      = address.networkId as number
  const expectedNetworkId     = getNetworkId(networkId)

  if (address.kind === ADDRESS_KIND.BYRON) {

    try {

      const byronNetwork      = decodeByronAddressNetwork(encodeAddress(address))

      return byronNetwork.networkId === expectedNetworkId && byronNetwork.protocolMagic === getNetworkMagic(networkId)

    } catch (_err: any) {

      return false
    }
  }

  return decodedNetworkId === expectedNetworkId
}

export const toAddress        = (
  maybeAddress:               MaybeAddress
): Address | null => {

  if (!maybeAddress)          { return null}

  if (typeof maybeAddress === 'string' || maybeAddress instanceof String) {

    return getAddressFromString(maybeAddress)
  }

  if (Buffer.isBuffer(maybeAddress)) {

    return getAddressFromBuffer(maybeAddress)
  }

  return isDecodedAddress(maybeAddress) ? maybeAddress : null
}

export const toAddressBech32  = (
  maybeAddress:               MaybeAddress,
  networkId?:                 NetworkId
): AddressString | null => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return null }

  if (!address.bytes) {

    address.bytes             = encodeAddress(address)
  }

  return encodeAddressByKind(address, networkId)
}

export const toAddressHex     = (
  maybeAddress:               MaybeAddress
): string | null => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return null }

  if (!address.bytes) {

    address.bytes             = encodeAddress(address)
  }

  return encodeHashNoNull(address.bytes).toString('hex')
}

// Prefixes describe an address tag. Multiple chains may use the same tag.
const getAddressPrefix        = (
  address:                    Address,
  networkId?:                 NetworkId
): string | null => {

  if (address.networkId !== 0 && address.networkId !== 1) { return null }

  const key                   = networkId ?? (address.networkId === 1 ? NETWORK_ID.MAINNET : NETWORK_ID.PREPROD)

  return address.kind === ADDRESS_KIND.REWARD ? networkStakeAddressPrefix[key] : networkAddressPrefix[key]
}

const encodeAddressByKind     = (
  address:                    Address,
  networkId?:                 NetworkId
): AddressString | null => {

  if (!address.bytes)         { return null }
  if (networkId !== undefined && !isAddressOnNetwork(address, networkId)) { return null }

  if (address.kind === ADDRESS_KIND.BYRON) {

    return base58.encode(address.bytes)
  }

  const prefix                = getAddressPrefix(address, networkId)

  return prefix ? encodeBech32(prefix, address.bytes) : null
}

export const getPaymentCred = (
  maybeAddress:               MaybeAddress
): Credential | null => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return null }

  if (address.kind === ADDRESS_KIND.BASE)       { return (address as       BaseAddress).paymentCred }
  if (address.kind === ADDRESS_KIND.ENTERPRISE) { return (address as EnterpriseAddress).paymentCred }
  if (address.kind === ADDRESS_KIND.POINTER)    { return (address as    PointerAddress).paymentCred }

  return null
}

export const getStakeCred = (
  maybeAddress:               MaybeAddress
): Credential | null => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return null }

  if (address.kind === ADDRESS_KIND.BASE)   { return (address as   BaseAddress).stakeCred }
  if (address.kind === ADDRESS_KIND.REWARD) { return (address as RewardAddress).stakeCred }

  return null
}

export const getAddressCredentials = (
  maybeAddress:               MaybeAddress
): { paymentCred: string | null, stakeCred: string | null } => {

  const address               = toAddress(maybeAddress)

  if (!address)               { return { paymentCred: null, stakeCred: null } }

  const paymentCred           = 'paymentCred' in address ? address.paymentCred : null
  const stakeCred             = 'stakeCred' in address ? address.stakeCred : null

  return {
    paymentCred: paymentCred ? encodeHashNoNull(paymentCred.hash).toString('hex') : null,
    stakeCred:   stakeCred   ? encodeHashNoNull(  stakeCred.hash).toString('hex') : null
  }
}
