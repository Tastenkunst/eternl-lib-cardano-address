# @eternl/cardano-address

## Unreleased

- Move the address library to a standalone Apache-2.0 repository with public npm access. Pin the public dependencies and use the network address metadata entry.
- Check address prefixes, decoded credentials, Byron magic and DRep identifiers. Preserve uint16 governance indices and classify scripts across module formats. Narrow decoded objects only and reject invalid base address construction.

## 0.70.3

### Patch Changes

- Parse, build and validate Cardano addresses and convert credential, governance and native script identifiers.
