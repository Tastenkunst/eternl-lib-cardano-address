# @eternl/cardano-address

## 0.78.0

### Minor Changes

- Align this package with the 0.78.0 release of the Eternl libraries.

### Patch Changes

- Updated dependencies
  - @eternl/network-id@0.78.0
  - @eternl/cbor@0.78.0
  - @eternl/primitives@0.78.0
  - @eternl/tools@0.78.0

## 0.77.0

### Minor Changes

- Align this package with the 0.77.0 release of the Eternl libraries.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.77.0
  - @eternl/network-id@0.77.0
  - @eternl/primitives@0.77.0
  - @eternl/tools@0.77.0

## 0.76.0

### Minor Changes

- Align this package with the 0.76.0 release of the Eternl libraries.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.76.0
  - @eternl/network-id@0.76.0
  - @eternl/primitives@0.76.0
  - @eternl/tools@0.76.0

## 0.75.0

### Minor Changes

- Align this package with the 0.75.0 release of the Eternl libraries.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.75.0
  - @eternl/network-id@0.75.0
  - @eternl/primitives@0.75.0
  - @eternl/tools@0.75.0

## 0.74.0

### Minor Changes

- Align this package with the 0.74.0 release of the Eternl libraries.

### Patch Changes

- Updated dependencies
  - @eternl/network-id@0.74.0
  - @eternl/cbor@0.74.0
  - @eternl/primitives@0.74.0
  - @eternl/tools@0.74.0

## 0.73.0

### Minor Changes

- Update the internal library dependencies for the 0.73.0 release.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.73.0
  - @eternl/network-id@0.73.0
  - @eternl/primitives@0.73.0
  - @eternl/tools@0.73.0

## 0.72.0

### Minor Changes

- Update the internal library dependencies for the 0.72.0 release.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.72.0
  - @eternl/network-id@0.72.0
  - @eternl/primitives@0.72.0
  - @eternl/tools@0.72.0

## 0.71.1

### Patch Changes

- Validate key and script reward credentials as 28-byte hashes before encoding. Emit canonical tagged DRep voter IDs and retain support for legacy input formats.
- Updated dependencies
  - @eternl/cbor@0.71.1
  - @eternl/network-id@0.71.1
  - @eternl/tools@0.71.1

## 0.71.0

### Minor Changes

- Update CBOR, network ID, primitives and tools to 0.71.0 while keeping the address API unchanged.

### Patch Changes

- Updated dependencies
  - @eternl/cbor@0.71.0
  - @eternl/network-id@0.71.0
  - @eternl/primitives@0.71.0
  - @eternl/tools@0.71.0

## 0.70.4

### Patch Changes

- Publish the standalone library under Apache-2.0. Use the address metadata entry from `@eternl/network-id@0.70.2` and pin the public dependencies.
- Validate Bech32 prefixes, decoded credentials, Byron protocol magic and DRep identifiers. Reject malformed base address inputs.
- Preserve governance action indices through 65535. Classify script credentials consistently across ESM and CommonJS.
- Narrow decoded objects in address-kind checks. Encoded inputs keep their original types.

## 0.70.3

### Patch Changes

- Parse, build and validate Cardano addresses and convert credential, governance and native script identifiers.
