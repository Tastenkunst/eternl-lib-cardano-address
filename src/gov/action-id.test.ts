import { expect, it }         from 'vitest'

import { encodeBech32 }       from '@eternl/tools/lib/bech32'

import {
  getGovActionIdProposalHash,
  getGovProposalId,
  getGovProposalIdFromHex,
}                             from './action-id'

const txHash                  = '00'.repeat(32)

it.each([
  [0, '00'], [17, '11'], [255, 'ff'], [256, '0100'], [4095, '0fff'], [65535, 'ffff']
] as const)('round-trips the full action index %i', (index, suffix) => {

  const encoded               = getGovProposalId(txHash, index)

  expect(encoded).toBe(getGovProposalIdFromHex(txHash + suffix))
  expect(getGovActionIdProposalHash(encoded)).toEqual({ txHash, index })
})

it('matches the single-byte action reference for an all-zero hash', () => {

  expect(getGovProposalId(txHash, 17)).toBe('gov_action1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpzklpgpf')
})

it('rejects incorrect hashes, noncanonical indices and unrelated prefixes', () => {

  for (const index of [-1, 0.1, NaN, Infinity, 65536]) {

    expect(() => getGovProposalId(txHash, index)).toThrow('invalidGovActionId')
  }

  for (const hash of ['', txHash.slice(2), 'gg'.repeat(32), txHash + '00']) {

    expect(() => getGovProposalId(hash, 1)).toThrow('invalidGovActionId')
  }

  for (const suffix of ['', '100', '0001', '010000', 'zz']) {

    expect(() => getGovProposalIdFromHex(txHash + suffix)).toThrow('invalidGovActionId')
  }

  for (const suffix of ['', '0001', '010000']) {

    expect(getGovActionIdProposalHash(encodeBech32('gov_action', Buffer.from(txHash + suffix, 'hex')))).toBeNull()
  }

  expect(getGovActionIdProposalHash(encodeBech32('gov_action_other', Buffer.alloc(33)))).toBeNull()
})
