import {
  describe,
  expect,
  it,
}                             from 'vitest'

import {
  cn,
  createTransactionOutput,
  createValue,
  decodeCbor,
  decodeTransactionOutput,
  encodeCborBuffer,
  encodeTransactionOutput,
}                             from '@eternl/cbor'
import { type NetworkId }     from '@eternl/network-id'

import {
  isAddressOnNetwork,
  isByronAddress,
  isScriptAddress,
  isValidAddress,
  isValidSendAddress,
  toAddress,
  toAddressBech32,
  toAddressHex,
}                             from './index'

// CSL Icarus addresses generated from zero-filled test entropy.
const fixtures                = [
  { network: 'mainnet', address: 'Ae2tdPwUPEZAWvGARGXYiHBumNXX37ct6wgenNL65r7JKh8js8Qrh4C9DSs' },
  { network: 'preprod', address: 'FHnt4NL7yPYJaAqDL8ErS5zwnJ1CmUsF1ADBoVJYkyYvhKmY83jTG5ePhRiNNEL' },
  { network: 'preview', address: 'FHnt4NL7yPYLDWsueo1L3afyQdWHkT6L5gzZWpzAMdbMMBNMwZXtsqZGzBkMQcc' },
] as const

describe('Byron send addresses', () => {

  it.each(fixtures)('accepts $network only on its own network', ({ network, address }) => {

    const decoded             = toAddress(address)!
    const hex                 = toAddressHex(decoded)!

    expect(decoded).not.toBeNull()
    expect(isScriptAddress(address)).toBe(false)
    expect(toAddressBech32(decoded)).toBe(address)

    for (const selected of [ 'mainnet', 'preprod', 'preview', 'guild', 'sancho' ] as NetworkId[]) {

      for (const input of [ address, hex, Buffer.from(hex, 'hex'), decoded ]) {

        expect(isByronAddress(input, selected)).toBe(selected === network)
        expect(isValidAddress(input, selected)).toBe(selected === network)
        expect(isValidSendAddress(input, selected)).toBe(selected === network)
      }

      expect(toAddressBech32(decoded, selected)).toBe(selected === network ? address : null)

      // Persisted objects from the old decoder may still contain the incorrect header nibble.
      expect(isAddressOnNetwork({ ...decoded, networkId: 2 as never }, selected)).toBe(selected === network)
    }
  })

  it.each(fixtures)('preserves the $network recipient through transaction output serialization', ({ address }) => {

    const output              = createTransactionOutput(toAddress(address)!, createValue(cn(2_000_000)))
    const encoded             = encodeCborBuffer(encodeTransactionOutput(output))
    const decoded             = decodeTransactionOutput(decodeCbor(encoded) as never)

    expect(toAddressBech32(decoded.address)).toBe(address)
    expect(decoded.amount.coin.toNumber()).toBe(2_000_000)
  })

  it('rejects an unsupported testnet and a corrupted Byron address', () => {

    const legacyTestnet       = '2cWKMJemoBakdSkN8TQY5hbkEgBUWubEjmMMAp7tTBbiS2MDGv8PcuJXDARPDswhHwpWh'
    const corrupted           = fixtures[1].address.slice(0, -1) + 'M'

    for (const network of [ 'mainnet', 'preprod', 'preview' ] as const) {

      expect(isValidSendAddress(legacyTestnet, network)).toBe(false)
      expect(isValidSendAddress(corrupted, network)).toBe(false)
    }
  })
})
