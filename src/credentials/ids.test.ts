import {
  describe,
  expect,
  it,
}                             from 'vitest'

import {
  CborHexString,
  createVoter,
  VOTER_TYPE,
}                             from '@eternl/cbor'
import {
  encodeBech32,
  PREFIX_BECH32,
}                             from '@eternl/tools/lib/bech32'
import { byteaToHex }         from '@eternl/tools/lib/hex'

import {
  getCalidusAddressFromKeyHash,
  getCCColdAddressFromKeyHash,
  getCCHotAddressFromKeyHash,
  getCredFromBech32Address,
  getDRepAddressFromKeyHash,
  getDRepCredentialsFromAddress,
  getGovActionIdProposalHash,
  getGovProposalIdFromHex,
  getPoolAddressFromKeyHash,
  getVoterBech32,
}                             from '../index'

describe('cardano-address/credentials', () => {

  it.each([false, true])('emits the tagged DRep id for voters (script %s)', script => {

    const hash                = '11'.repeat(28)
    const type                = script ? VOTER_TYPE.DREP_SCRIPT_HASH : VOTER_TYPE.DREP_KEY_HASH
    const id                  = getVoterBech32(createVoter(type, new CborHexString(hash)))

    expect(id).toBe(getDRepAddressFromKeyHash(hash, script))
    expect(id).toMatch(/^drep1/)
    expect(getDRepCredentialsFromAddress(id).type.toString()).toBe(script ? '1' : '0')
  })

  it('encodes and decodes bech32 credential ids', () => {

    const keyHash             = 'aa'.repeat(28)
    const poolId              = getPoolAddressFromKeyHash(keyHash)

    expect(getCredFromBech32Address(poolId)).toBe(keyHash)

    const drepId              = getDRepAddressFromKeyHash(keyHash, true)
    const drepCreds           = getDRepCredentialsFromAddress(drepId)

    expect(drepCreds.type.toString()).toBe('1')
    expect(byteaToHex(drepCreds.hash)).toBe(keyHash)

    expect(getCCColdAddressFromKeyHash(keyHash, false).startsWith(`${PREFIX_BECH32.CC_COLD}1`)).toBe(true)
    expect(getCCHotAddressFromKeyHash(keyHash, true).startsWith(`${PREFIX_BECH32.CC_HOT}1`)).toBe(true)
    expect(getCalidusAddressFromKeyHash(keyHash).startsWith(`${PREFIX_BECH32.CALIDUS}1`)).toBe(true)
  })

  it('checks legacy and tagged DRep prefixes, roles and lengths', () => {

    const hash                = '23'.repeat(28)
    const decode              = (prefix: string, value: string) => getDRepCredentialsFromAddress(encodeBech32(prefix, Buffer.from(value, 'hex')))

    for (const [prefix, payload, type] of [
      ['drep', hash, '0'], ['drep_script', hash, '1'],
      ['drep', '22' + hash, '0'], ['drep', '23' + hash, '1'], ['drep_script', '23' + hash, '1']
    ] as const) {

      const cred              = decode(prefix, payload)

      expect(cred.hash.toString()).toBe(hash)
      expect(cred.type.toString()).toBe(type)
    }

    for (const [prefix, payload] of [
      ['drep_other', hash], ['drep', '23'], ['drep', '13' + hash],
      ['drep_script', '22' + hash], ['drep', '2300' + hash]
    ] as const) {

      expect(() => decode(prefix, payload)).toThrow('invalidDRepId')
    }
  })

  it('encodes and decodes governance action ids', () => {

    const txHash              = 'bb'.repeat(32)
    const govActionHash       = new CborHexString(`${txHash}07`)
    const govActionId         = getGovProposalIdFromHex(govActionHash)

    expect(getGovActionIdProposalHash(govActionId)).toEqual({ txHash, index: 7 })
    expect(getGovActionIdProposalHash('invalid')).toBeNull()
  })
})
