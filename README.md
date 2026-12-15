# @eternl/cardano-address

Build and parse Cardano addresses, check their network tags, and convert
credentials, governance identifiers and native script hashes. The library
works with public data and needs no node connection or signing keys.

## Getting started

```sh
npm install @eternl/cardano-address @scure/base@2.4.0
```

The package exposes a single root entry for ESM and CommonJS.

```js
import {
  getEnterpriseAddressBech32FromCred,
  getAddressCredentials,
  isValidSendAddress,
  toAddress,
} from '@eternl/cardano-address'

const payment = '11'.repeat(28)
const encoded = getEnterpriseAddressBech32FromCred(payment, 'preprod', false)
const decoded = toAddress(encoded)

console.log(isValidSendAddress(encoded, 'preprod')) // true
console.log(isValidSendAddress(encoded, 'mainnet')) // false
console.log(getAddressCredentials(decoded).paymentCred === payment) // true
```

The example uses a synthetic hash. Use a recipient's actual address for payments.
The codecs use `Buffer`. Browser builds need a compatible implementation.
The Base58 peer is `@scure/base`. See [package.json](./package.json) for the
supported version and the pinned public dependencies.

## Choosing an address check

- `toAddress` accepts Bech32, Byron Base58, hexadecimal strings, buffers and
  decoded address objects. It returns a decoded address or `null`.
- `isValidAddress` checks a decoded or encoded value against the selected
  network. `isValidSendAddress` also excludes reward addresses. Both reject
  trailing address bytes. Byron validation checks protocol magic.
- A Bech32 prefix must match the address kind and header tag. Several chains
  share a tag, including Preprod and Preview. Select the chain separately.
  Address checks do not prove ownership or establish a chain's identity.
- Kind predicates such as `isEnterpriseAddress` narrow decoded objects.
  An encoded input stays a string. `getBaseAddressFromCred` requires two
  well-formed 28-byte credential hashes and throws on invalid input.

## Identifiers

`getDRepCredentialsFromAddress` accepts legacy 28-byte identifiers and
CIP-129 tagged 29-byte credentials with a matching role.
`getNativeScriptCredFromHex` accepts nonempty whole-byte hex and delegates
script hashing to `@eternl/cbor`.

```js
import { getGovProposalId, getGovActionIdProposalHash } from '@eternl/cardano-address'

const id = getGovProposalId('00'.repeat(32), 256)
console.log(getGovActionIdProposalHash(id)?.index) // 256
```

A governance reference has a 32-byte transaction hash followed by an index
from 0 through 65535. Use one byte through 255 and two big-endian bytes above
it. Builders reject malformed input. Decoding an invalid identifier returns
`null`.

## Development

Use Node.js 24 and the pinned pnpm version. Run `pnpm install --frozen-lockfile`
and `pnpm build`, then `pnpm typecheck`, `pnpm test`, `pnpm llms:check` and `pnpm test:packed`.
The packed checks load both ESM and CommonJS and compile TypeScript consumers.

## License

The source and npm releases starting with 0.70.4 use [Apache-2.0](./LICENSE).
Earlier releases retain their original terms. See [NOTICE](./NOTICE) for test data provenance.
