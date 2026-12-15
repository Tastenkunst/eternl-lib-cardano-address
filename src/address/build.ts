import { encodeAddress }      from '@eternl/cbor'
import {
  type Address,
  type BaseAddress,
  type Credential,
  type EnterpriseAddress,
  type PointerAddress,
  type RewardAddress,
  createBaseAddress,
  createCredential,
  createEnterpriseAddress,
  createRewardAddress,
}                             from '@eternl/cbor/decode/types'
import {
  type AddressType,
  type NetworkId              as CborNetworkId,
  ADDRESS_KIND,
  ADDRESS_TYPE,
  CREDENTIAL_TYPE,
}                             from '@eternl/cbor/encode/types'
import { CborHexString }      from '@eternl/cbor/lib'
import {
  type NetworkId,
  getNetworkId,
  networkAddressPrefix,
  networkStakeAddressPrefix,
}                             from '@eternl/network-id/address'
import {
  type AddressBech32,
  type CredHex,
}                             from '@eternl/primitives'
import { encodeBech32 }       from '@eternl/tools/lib/bech32'
import {
  byteaToHex,
  isHexString,
}                             from '@eternl/tools/lib/hex'

import { ErrorKeys }          from '../error'
import {
  type MaybeAddress,
  toAddress,
  toAddressBech32,
}                             from './parse'

const normalizeCredentialHex  = (
  cred:                       string
): string => {

  const normalized            = byteaToHex(cred).toLowerCase()

  if (normalized.length !== 56 || !isHexString(normalized)) {

    throw new Error(`${ErrorKeys.INVALID_HEX}.${cred}`)
  }

  return normalized
}

const createAddressCredential = (
  cred:                       string,
  isScript:                   boolean
): Credential => {

  return createCredential(
    isScript ? CREDENTIAL_TYPE.SCRIPT : CREDENTIAL_TYPE.KEY,
    new CborHexString(normalizeCredentialHex(cred))
  )
}

const getCborNetworkId        = (
  networkId:                  NetworkId
): CborNetworkId => {

  return getNetworkId(networkId) as CborNetworkId
}

const encodeAddressByPrefix   = (
  prefix:                     string,
  address:                    Address
): AddressBech32 => {

  return encodeBech32(prefix, encodeAddress(address))
}

export const getAddressFromCred = (
  _paymentCred:               CredHex | null,
  _stakeCred:                 CredHex | null,
  networkId:                  NetworkId,
  isPayScript:                boolean = false,
  isStakeScript:              boolean = false
): Address | null => {

  if (!_paymentCred && !_stakeCred)               { return null }
  if (_paymentCred && _paymentCred.length !== 56) { return null } // 28 * 2 = 56
  if (  _stakeCred &&   _stakeCred.length !== 56) { return null }

  const paymentCred: Credential | undefined = _paymentCred ? createAddressCredential(_paymentCred,   isPayScript) : undefined
  const stakeCred:   Credential | undefined =   _stakeCred ? createAddressCredential(  _stakeCred, isStakeScript) : undefined

  if (!paymentCred && !stakeCred) { return null }

  const addressType           = getAddressTypeByCredentials(paymentCred, stakeCred)

  if (!isValidAddressType(addressType)) { return null }

  const cborNetworkId         = getCborNetworkId(networkId)

  if (addressType === ADDRESS_TYPE.REWARD_KEY || addressType === ADDRESS_TYPE.REWARD_SCRIPT) {

    return createRewardAddress(
      addressType,
      cborNetworkId,
      stakeCred!
    )
  }

  if (addressType === ADDRESS_TYPE.ENTERPRISE_KEY || addressType === ADDRESS_TYPE.ENTERPRISE_SCRIPT) {

    return createEnterpriseAddress(
      addressType,
      cborNetworkId,
      paymentCred!
    )
  }

  if (!paymentCred || !stakeCred) { return null }

  return createBaseAddress(
    addressType,
    cborNetworkId,
    paymentCred,
    stakeCred
  )
}

export const getRewardAddressFromCred = (
  stakeCred:                  string,
  networkId:                  NetworkId,
  isStakeScript:              boolean
): Address => {

  const addressType: AddressType = isStakeScript ? ADDRESS_TYPE.REWARD_SCRIPT : ADDRESS_TYPE.REWARD_KEY
  return createRewardAddress(
    addressType,
    getCborNetworkId(networkId),
    createAddressCredential(stakeCred, isStakeScript)
  )
}

export const getRewardAddressFromCredential = (
  cred:                       Credential,
  networkId:                  NetworkId
): Address => {

  const addressType: AddressType = cred.type.eq(CREDENTIAL_TYPE.SCRIPT) ? ADDRESS_TYPE.REWARD_SCRIPT : ADDRESS_TYPE.REWARD_KEY
  return createRewardAddress(
    addressType,
    getCborNetworkId(networkId),
    cred
  )
}

export const getRewardAddressBech32FromCred = (
  stakeCred:                  string,
  networkId:                  NetworkId,
  isStakeScript:              boolean
): AddressBech32 => {

  return encodeAddressByPrefix(networkStakeAddressPrefix[networkId], getRewardAddressFromCred(stakeCred, networkId, isStakeScript))
}

export const getRewardAddressBech32FromCredential = (
  cred:                       Credential,
  networkId:                  NetworkId
): AddressBech32 => {

  return encodeAddressByPrefix(networkStakeAddressPrefix[networkId], getRewardAddressFromCredential(cred, networkId))
}

export const getBaseAddressFromCred = (
  _paymentCred:               CredHex,
  _stakeCred:                 CredHex,
  networkId:                  NetworkId,
  isPayScript:                boolean,
  isStakeScript:              boolean
): BaseAddress => {

  const address               = getAddressFromCred(_paymentCred, _stakeCred, networkId, isPayScript, isStakeScript)

  if (!address || address.kind !== ADDRESS_KIND.BASE) {

    throw new Error(ErrorKeys.INVALID_ADDRESS)
  }

  return address
}

export const getBaseAddressBech32FromCred = (
  _paymentCred:               CredHex,
  _stakeCred:                 CredHex,
  networkId:                  NetworkId,
  isPayScript:                boolean,
  isStakeScript:              boolean
): AddressBech32 => {

  return encodeAddressByPrefix(networkAddressPrefix[networkId], getBaseAddressFromCred(_paymentCred, _stakeCred, networkId, isPayScript, isStakeScript))
}

export const getEnterpriseAddressFromCred = (
  paymentCred:                CredHex,
  networkId:                  NetworkId,
  isPayScript:                boolean
): EnterpriseAddress => {

  const addressType: AddressType = isPayScript ? ADDRESS_TYPE.ENTERPRISE_SCRIPT : ADDRESS_TYPE.ENTERPRISE_KEY

  return createEnterpriseAddress(
    addressType,
    getCborNetworkId(networkId),
    createAddressCredential(paymentCred, isPayScript)
  ) as EnterpriseAddress
}

export const getEnterpriseAddressBech32FromCred = (
  paymentCred:                string,
  networkId:                  NetworkId,
  isPayScript:                boolean
): AddressBech32 => {

  return encodeAddressByPrefix(networkAddressPrefix[networkId], getEnterpriseAddressFromCred(paymentCred, networkId, isPayScript))
}

export const isValidAddressType = (
  maybeAddressType:           AddressType | null | undefined
): maybeAddressType is AddressType => {

  return maybeAddressType === ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_KEY ||
         maybeAddressType === ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_SCRIPT ||
         maybeAddressType === ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_KEY ||
         maybeAddressType === ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_SCRIPT ||
         maybeAddressType === ADDRESS_TYPE.ENTERPRISE_KEY ||
         maybeAddressType === ADDRESS_TYPE.ENTERPRISE_SCRIPT ||
         maybeAddressType === ADDRESS_TYPE.REWARD_KEY ||
         maybeAddressType === ADDRESS_TYPE.REWARD_SCRIPT
}

// Only returns BASE_*, ENTERPRISE_* or REWARD_* address types, never POINTER or BYRON types.
export const getAddressTypeByCredentials = (
  paymentCred:                  Credential | null | undefined,
  stakeCred:                    Credential | null | undefined
): AddressType | null => {

  if (!paymentCred && !stakeCred) { return null }

  const isPaymentScript         = paymentCred?.type.eq(CREDENTIAL_TYPE.SCRIPT) ?? false
  const isStakeScript           = stakeCred?.type.eq(CREDENTIAL_TYPE.SCRIPT) ?? false

  if (!paymentCred &&  stakeCred) { return   isStakeScript ? ADDRESS_TYPE.REWARD_SCRIPT     : ADDRESS_TYPE.REWARD_KEY }
  if ( paymentCred && !stakeCred) { return isPaymentScript ? ADDRESS_TYPE.ENTERPRISE_SCRIPT : ADDRESS_TYPE.ENTERPRISE_KEY }

       if ( isPaymentScript &&  isStakeScript) { return ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_SCRIPT }
  else if ( isPaymentScript && !isStakeScript) { return ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_KEY }
  else if (!isPaymentScript &&  isStakeScript) { return ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_SCRIPT }

  return ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_KEY
}

export const getFrankenAddress = (
  maybeAddress1:                MaybeAddress,
  maybeAddress2:                MaybeAddress
): BaseAddress | null => {

  const address1              = toAddress(maybeAddress1)
  const address2              = toAddress(maybeAddress2)

  if (!address1 || !address2) { return null }

  if (
    address1.kind !== ADDRESS_KIND.BASE &&
    address1.kind !== ADDRESS_KIND.ENTERPRISE &&
    address1.kind !== ADDRESS_KIND.POINTER
  ) {

    return null
  }

  if (
    address2.kind !== ADDRESS_KIND.BASE &&
    address2.kind !== ADDRESS_KIND.REWARD
  ) {

    return null
  }

  const paymentCred           = (address1 as BaseAddress | EnterpriseAddress | PointerAddress).paymentCred
  const stakeCred             = (address2 as BaseAddress | RewardAddress).stakeCred

  const addressType           = getAddressTypeByCredentials(paymentCred, stakeCred)

  if (!isValidAddressType(addressType)) { return null }

  return createBaseAddress(
    addressType,
    address1.networkId,
    paymentCred,
    stakeCred
  )
}

export const getFrankenAddressBech32 = (
  maybeAddress1:              MaybeAddress,
  maybeAddress2:              MaybeAddress
): AddressBech32 | null => {

  const frankenAddress        = getFrankenAddress(maybeAddress1, maybeAddress2)

  if (!frankenAddress)        { return null }

  return toAddressBech32(frankenAddress)
}

export const isSameAddress    = (
  maybeAddress1:              MaybeAddress,
  maybeAddress2:              MaybeAddress,
): boolean => {

  const addrBech32            = toAddressBech32(maybeAddress1)
  const _addrBech32           = toAddressBech32(maybeAddress2)

  if (!addrBech32)            { return false }
  if (!_addrBech32)           { return false }

  return addrBech32 === _addrBech32
}
