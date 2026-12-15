import assert                 from 'node:assert/strict'
import { createRequire }      from 'node:module'

import * as esm               from '@eternl/cardano-address'

const require                 = createRequire(import.meta.url)
const cjs                     = require('@eternl/cardano-address')
const hash                    = '11'.repeat(28)
const txHash                  = '00'.repeat(32)

assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort())

for (const [producer, consumer] of [[esm, cjs], [cjs, esm]]) {

  const encoded               = producer.getEnterpriseAddressBech32FromCred(hash, 'preprod', true)
  const decoded               = producer.toAddress(encoded)

  assert.match(encoded, /^addr_test1/)
  assert.equal(consumer.isValidSendAddress(encoded, 'preprod'), true)
  assert.equal(consumer.isValidSendAddress(encoded, 'mainnet'), false)
  assert.equal(consumer.getAddressTypeByCredentials(decoded.paymentCred, null), 7)
  assert.equal(consumer.isPaymentScriptAddress(decoded), true)
  assert.equal(consumer.toAddressHex(decoded), '70' + hash)

  const reward                = producer.getRewardAddressBech32FromCred(hash, 'mainnet', false)
  const drep                  = producer.getDRepAddressFromKeyHash(hash, true)

  assert.equal(consumer.isValidAddress(reward, 'mainnet'), true)
  assert.equal(consumer.isValidSendAddress(reward, 'mainnet'), false)
  assert.equal(consumer.getDRepCredentialsFromAddress(drep).hash.toString(), hash)
  assert.match(consumer.getNativeScriptCredFromHex('8200581c' + hash), /^[0-9a-f]{56}$/)

  for (const index of [0, 255, 256, 65535]) {

    const id                  = producer.getGovProposalId(txHash, index)

    assert.deepEqual(consumer.getGovActionIdProposalHash(id), { txHash, index })
  }
}
