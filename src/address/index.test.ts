import {
  describe,
  expect,
  expectTypeOf,
  it,
}                             from 'vitest'

import {
  type BaseAddress,
  type ByronAddress,
  type EnterpriseAddress,
  type PointerAddress,
  createCredential,
  createPointerAddress,
}                             from '@eternl/cbor/decode/types'
import {
  ADDRESS_KIND,
  ADDRESS_TYPE,
  CREDENTIAL_TYPE,
}                             from '@eternl/cbor/encode/types'
import { CborHexString, cn }  from '@eternl/cbor/lib'
import { NETWORK_ID }         from '@eternl/network-id'
import { encodeBech32 }       from '@eternl/tools/lib/bech32'
import { byteaToHex }         from '@eternl/tools/lib/hex'

import {
  getAddressTypeByCredentials,
  getBaseAddressBech32FromCred,
  getBaseAddressFromCred,
  getEnterpriseAddressFromCred,
  getFrankenAddress,
  getRewardAddressBech32FromCred,
  getRewardAddressBech32FromCredential,
  getRewardAddressFromCred,
  getRewardAddressFromCredential,
  isBaseAddress,
  isByronAddress,
  isEnterpriseAddress,
  isPaymentScriptAddress,
  isPointerAddress,
  isRewardAddress,
  isScriptAddress,
  isStakeScriptAddress,
  isValidAddress,
  isValidSendAddress,
  toAddress,
  toAddressBech32,
  toAddressHex,
}                             from './index'

describe('cardano-address', () => {

  it.each([false, true])('validates reward credentials before encoding (script %s)', script => {

    const type                = script ? CREDENTIAL_TYPE.SCRIPT : CREDENTIAL_TYPE.KEY
    const make                = (hex: string) => createCredential(type, new CborHexString(hex))

    for (const hash of ['', 'aa', 'aa'.repeat(27), 'aa'.repeat(29), 'xx'.repeat(28)]) {

      expect(() => getRewardAddressFromCredential(make(hash), 'mainnet')).toThrow()
      expect(() => getRewardAddressBech32FromCredential(make(hash), 'mainnet')).toThrow()
      expect(() => getRewardAddressBech32FromCred(hash, 'mainnet', script)).toThrow()
    }

    const hash                = 'aa'.repeat(28)
    const address             = getRewardAddressBech32FromCredential(make(hash), 'mainnet')

    expect(address).toBe(getRewardAddressBech32FromCred(hash, 'mainnet', script))
    expect(isRewardAddress(address, 'mainnet')).toBe(true)
    expect(isValidAddress(address, 'mainnet')).toBe(true)
  })

  const paymentCred           = '11'.repeat(28)
  const stakeCred             = '22'.repeat(28)

  it('builds and parses base / enterprise / reward addresses', () => {

    const baseAddress         = getBaseAddressFromCred(paymentCred, stakeCred, NETWORK_ID.MAINNET, false, false)
    const enterpriseAddress   = getEnterpriseAddressFromCred(paymentCred, NETWORK_ID.MAINNET, false)
    const rewardAddress       = getRewardAddressFromCred(stakeCred, NETWORK_ID.MAINNET, false)

    expect(isBaseAddress(baseAddress, NETWORK_ID.MAINNET)).toBe(true)
    expect(isEnterpriseAddress(enterpriseAddress, NETWORK_ID.MAINNET)).toBe(true)
    expect(isRewardAddress(rewardAddress, NETWORK_ID.MAINNET)).toBe(true)

    expect(isValidSendAddress(baseAddress, NETWORK_ID.MAINNET)).toBe(true)
    expect(isValidAddress(rewardAddress, NETWORK_ID.MAINNET)).toBe(true)

    const addressBech32       = toAddressBech32(baseAddress)
    const address             = toAddress(addressBech32) as BaseAddress

    expect(address.kind).not.toBeNull()
    expect(byteaToHex(address.paymentCred.hash)).toBe(paymentCred)
    expect(byteaToHex(address.stakeCred.hash)).toBe(stakeCred)

    expect(address.bytes).not.toBeNull()
    expect(Buffer.isBuffer(address.bytes)).toBe(true)
  })

  it('checks the prefix against the address kind and tag while preserving byte inputs', () => {

    const hex                 = '60' + paymentCred
    const bytes               = Buffer.from(hex, 'hex')
    const encoded             = encodeBech32('addr_test', bytes)

    for (const input of [hex, '\\x' + hex, bytes, encoded, encoded.toUpperCase()]) {

      expect(isValidSendAddress(input, 'preprod')).toBe(true)
      expect(isValidSendAddress(input, 'preview')).toBe(true)
      expect(toAddressBech32(input, 'preprod')).toBe(encoded)
      expect(toAddressBech32(input, 'mainnet')).toBeNull()
    }

    for (const prefix of ['pool', 'addr', 'stake', 'stake_test']) {

      const wrong             = encodeBech32(prefix, bytes)

      expect(toAddress(wrong)).toBeNull()
      expect(isValidSendAddress(wrong, 'preprod')).toBe(false)
    }

    const reward              = Buffer.from('e0' + stakeCred, 'hex')

    expect(isValidAddress(encodeBech32('addr_test', reward), 'preprod')).toBe(false)
    expect(isValidAddress(encodeBech32('stake_test', reward), 'preprod')).toBe(true)
    expect(isValidSendAddress(encodeBech32('stake_test', reward), 'preprod')).toBe(false)
    expect(isValidSendAddress(encodeBech32('addr', Buffer.from('61' + paymentCred, 'hex')), 'afvt')).toBe(true)
    expect(isValidSendAddress(encodeBech32('addr_test', Buffer.from('62' + paymentCred, 'hex')), 'preprod')).toBe(false)
  })

  it('rejects incomplete or contradictory address objects and extra send bytes', () => {

    const valid               = getEnterpriseAddressFromCred(paymentCred, 'preprod', false)

    for (const address of [
      { kind: 'enterprise', networkId: 0 },
      { ...valid, paymentCred: undefined },
      { ...valid, paymentCred: { ...valid.paymentCred, hash: 'ff' } },
      { ...valid, networkId: '0' },
      { ...valid, addressType: ADDRESS_TYPE.ENTERPRISE_SCRIPT },
      { ...valid, addressType: ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_KEY },
      { ...valid, bytes: Buffer.from('60' + stakeCred, 'hex') },
      { ...valid, kind: 'pointer', addressType: ADDRESS_TYPE.POINTER_KEY },
    ]) {

      expect(isValidSendAddress(address as never, 'preprod')).toBe(false)
      expect(toAddressHex(address as never)).toBeNull()
    }

    const historical          = { ...valid, additionalBytes: new CborHexString('01') }

    expect(toAddressHex(historical)).toBe('60' + paymentCred + '01')
    expect(isValidSendAddress(historical, 'preprod')).toBe(false)
  })

  it('narrows decoded addresses only and classifies credentials by value', () => {

    const script              = createCredential(cn(1), new CborHexString(paymentCred))
    const key                 = createCredential(cn(0), new CborHexString(stakeCred))

    expect(getAddressTypeByCredentials(script, key)).toBe(ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_KEY)
    expect(getAddressTypeByCredentials(key, script)).toBe(ADDRESS_TYPE.BASE_PAYMENT_KEY_STAKE_SCRIPT)
    expect(getAddressTypeByCredentials(script, null)).toBe(ADDRESS_TYPE.ENTERPRISE_SCRIPT)
    expect(getAddressTypeByCredentials(null, script)).toBe(ADDRESS_TYPE.REWARD_SCRIPT)

    const encoded: string     = '60' + paymentCred
    const decoded             = toAddress(encoded)

    if (isEnterpriseAddress(encoded, 'preprod')) {

      expectTypeOf(encoded).toEqualTypeOf<string>()
    }

    if (isEnterpriseAddress(decoded, 'preprod')) {

      expectTypeOf(decoded).toEqualTypeOf<EnterpriseAddress>()
    }
  })

  it('never returns null or a different kind from a base address builder', () => {

    for (const build of [getBaseAddressFromCred, getBaseAddressBech32FromCred]) {

      expect(() => build('ff', stakeCred, 'preprod', false, false)).toThrow('invalidAddress')
      expect(() => build(paymentCred, '', 'preprod', false, false)).toThrow('invalidAddress')
    }
  })

  it('parses pointer addresses and script checks', () => {

    const pointerAddressObj   = createPointerAddress(
      ADDRESS_TYPE.POINTER_KEY,
      1,
      createCredential(CREDENTIAL_TYPE.KEY, new CborHexString(paymentCred)),
      cn(10),
      cn(20),
      cn(30)
    )
    const pointerAddrBech32   = toAddressBech32(pointerAddressObj, NETWORK_ID.MAINNET)
    const pointerAddr         = toAddress(pointerAddrBech32) as PointerAddress

    expect(pointerAddr).not.toBeNull()
    expect(isValidSendAddress(pointerAddr, 'mainnet')).toBe(true)
    expect(isValidSendAddress(toAddressHex(pointerAddr) + '01', 'mainnet')).toBe(false)
    expect(isValidSendAddress({ ...pointerAddr, stakePointer: { ...pointerAddr.stakePointer, slot: cn(11) } }, 'mainnet')).toBe(false)
    expect(byteaToHex(pointerAddr!.paymentCred.hash)).toBe(paymentCred)
    expect(pointerAddr?.stakePointer?.slot.toString()).toBe('10')
    expect(pointerAddr?.stakePointer?.txIndex.toString()).toBe('20')
    expect(pointerAddr?.stakePointer?.certIndex.toString()).toBe('30')
    expect(isPointerAddress(pointerAddr, NETWORK_ID.MAINNET)).toBe(true)

    const scriptBase          = getBaseAddressFromCred(paymentCred, stakeCred, NETWORK_ID.MAINNET, true, false)

    expect(scriptBase.addressType).toBe(ADDRESS_TYPE.BASE_PAYMENT_SCRIPT_STAKE_KEY)
    expect(isScriptAddress(scriptBase)).toBe(true)
    expect(isPaymentScriptAddress(scriptBase)).toBe(true)
    expect(isStakeScriptAddress(scriptBase)).toBe(false)
  })

  it('keeps base address script roles aligned with header bits', () => {

    const paymentScriptBase   = getBaseAddressFromCred(paymentCred, stakeCred, NETWORK_ID.MAINNET, true, false)
    const paymentScriptAddr   = toAddress(paymentScriptBase) as BaseAddress

    expect(paymentScriptAddr.paymentCred.type.eq(CREDENTIAL_TYPE.SCRIPT)).toBe(true)
    expect(paymentScriptAddr.stakeCred.type.eq(CREDENTIAL_TYPE.KEY)).toBe(true)
    expect(isPaymentScriptAddress(paymentScriptBase)).toBe(true)
    expect(isStakeScriptAddress(paymentScriptBase)).toBe(false)

    const stakeScriptBase     = getBaseAddressFromCred(paymentCred, stakeCred, NETWORK_ID.MAINNET, false, true)
    const stakeScriptAddr     = toAddress(stakeScriptBase) as BaseAddress

    expect(stakeScriptAddr.paymentCred.type.eq(CREDENTIAL_TYPE.KEY)).toBe(true)
    expect(stakeScriptAddr.stakeCred.type.eq(CREDENTIAL_TYPE.SCRIPT)).toBe(true)
    expect(isPaymentScriptAddress(stakeScriptBase)).toBe(false)
    expect(isStakeScriptAddress(stakeScriptBase)).toBe(true)
  })

  it('builds franken addresses', () => {

    const enterpriseAddress   = getEnterpriseAddressFromCred(paymentCred, NETWORK_ID.MAINNET, false)
    const rewardAddress       = getRewardAddressFromCred(stakeCred, NETWORK_ID.MAINNET, false)
    const franken             = getFrankenAddress(enterpriseAddress, rewardAddress)

    expect(franken).not.toBeNull()

    expect(byteaToHex(franken!.paymentCred.hash)).toBe(paymentCred)
    expect(byteaToHex(franken!.stakeCred.hash)).toBe(stakeCred)
  })

  it('handles byron and invalid addresses', () => {

    // Synthetic Byron root (0x11) and opaque path attribute (0x22), each 28 bytes.
    const byronAddrBS58       = 'DdzFFzCqrhsg1jA9uQ2HEkC8EAEnwknTjxbo787vY5ogWtvoRU9Dzysbmtmn3RP4bp2cHH4c2dv9pGWteKLTSiJZSUN9PrNNBemm3pdR'
    const byronAddress        = toAddress(byronAddrBS58) as ByronAddress

    expect(byronAddress.kind === ADDRESS_KIND.BYRON).toBe(true)
    expect(isByronAddress(byronAddress, NETWORK_ID.MAINNET)).toBe(true)

    const invalidAddress      = toAddress('invalid-address-input')

    expect(invalidAddress).toBeNull()
    expect(isValidAddress('invalid-address-input', NETWORK_ID.MAINNET)).toBe(false)
  })
})
