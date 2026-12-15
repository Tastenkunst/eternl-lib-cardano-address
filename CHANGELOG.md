# @eternl/cardano-address

## 0.70.4

### Patch Changes

- Publish the standalone library under Apache-2.0. Use the address metadata entry from `@eternl/network-id@0.70.2` and pin the public dependencies.
- Validate Bech32 prefixes, decoded credentials, Byron protocol magic and DRep identifiers. Reject malformed base address inputs.
- Preserve governance action indices through 65535. Classify script credentials consistently across ESM and CommonJS.
- Narrow decoded objects in address-kind checks. Encoded inputs keep their original types.

## 0.70.3

### Patch Changes

- Parse, build and validate Cardano addresses and convert credential, governance and native script identifiers.
