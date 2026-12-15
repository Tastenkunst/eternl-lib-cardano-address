import assert                 from 'node:assert/strict'
import { execFileSync }       from 'node:child_process'
import { access, copyFile, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir }             from 'node:os'
import { join }               from 'node:path'

const scratch                 = await mkdtemp(join(tmpdir(), 'eternl-cardano-address-packed-'))
const modules                 = join(scratch, 'node_modules')
const packed                  = join(modules, '@eternl/cardano-address')
const readManifest            = async root => JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

try {

  execFileSync('pnpm', [ 'pack', '--pack-destination', scratch ])

  const tarball               = (await readdir(scratch)).find(name => name.endsWith('.tgz'))

  assert.ok(tarball, 'Missing package tarball')
  execFileSync('tar', [ '-xzf', join(scratch, tarball), '-C', scratch ])
  await mkdir(join(modules, '@eternl'), { recursive: true })
  await rename(join(scratch, 'package'), packed)

  const manifest              = await readManifest(packed)
  const source                = await readManifest('.')

  const index                 = await readFile(join(packed, 'llms.txt'), 'utf8')

  for (const [, link] of index.matchAll(/\]\((\.\/[^)#]+)(?:#[^)]*)?\)/g)) {

    await access(join(packed, link))
  }

  assert.deepEqual(await readFile(join(packed, 'CHANGELOG.md')), await readFile('CHANGELOG.md'))
  assert.equal(manifest.name, '@eternl/cardano-address')
  assert.equal(manifest.publishConfig.access, 'public')
  assert.equal(manifest.license, 'Apache-2.0')
  assert.deepEqual(manifest.dependencies, source.dependencies)
  assert.deepEqual(Object.keys(manifest.dependencies).sort(), [ '@eternl/cbor', '@eternl/network-id', '@eternl/primitives', '@eternl/tools' ])
  assert.deepEqual(manifest.peerDependencies, source.peerDependencies)
  assert.deepEqual(Object.keys(manifest.peerDependencies), [ '@scure/base' ])
  assert.deepEqual(Object.keys(manifest.exports), [ '.' ])
  assert.match(await readFile(join(packed, 'LICENSE'), 'utf8'), /Apache License\s+Version 2\.0/)
  assert.deepEqual((await readdir(packed)).sort(), [ 'CHANGELOG.md', 'LICENSE', 'NOTICE', 'README.md', 'dist', 'llms.txt', 'package.json' ])

  for (const file of [ 'LICENSE', 'NOTICE', 'llms.txt' ]) {

    assert.deepEqual(await readFile(join(packed, file)), await readFile(file), file)
  }

  for (const file of await readdir(join(packed, 'dist'), { recursive: true })) {

    assert.doesNotMatch(file, /\.test[.\w]*$|\.json$/)

    if (file.endsWith('.map')) {

      const map               = JSON.parse(await readFile(join(packed, 'dist', file), 'utf8'))

      for (const path of map.sources) {

        assert.match(path, /^(\.\.\/)+src\//)
        assert.doesNotMatch(path, /\.test\.|node_modules|\bsrc\/.*\.\.\//)
      }
    }
  }

  // Resolve only the declared dependencies and Node types from the installed checkout.
  const dependencies          = { ...manifest.dependencies, ...manifest.peerDependencies, '@types/node': source.devDependencies['@types/node'] }

  for (const [name, version] of Object.entries(dependencies)) {

    assert.match(version, /^\d+\.\d+\.\d+$/, name)
    await mkdir(join(modules, name, '..'), { recursive: true })
    await symlink(await realpath(join('node_modules', name)), join(modules, name), 'junction')
  }

  await copyFile(new URL('./consumer.mjs', import.meta.url), join(scratch, 'consumer.mjs'))

  execFileSync(process.execPath, [ 'consumer.mjs' ], { cwd: scratch, stdio: 'inherit' })

  const consumer              = [
    "import { getEnterpriseAddressBech32FromCred, isEnterpriseAddress, toAddress, getGovProposalId, getGovActionIdProposalHash } from '@eternl/cardano-address'",
    "const encoded: string = getEnterpriseAddressBech32FromCred('11'.repeat(28), 'preprod', false)",
    "const decoded = toAddress(encoded)",
    "if (isEnterpriseAddress(decoded, 'preprod')) { decoded.paymentCred.hash.toString() }",
    "if (isEnterpriseAddress(encoded, 'preprod')) {",
    "  // @ts-expect-error a check on a string does not turn it into an address object",
    "  encoded.paymentCred",
    "}",
    "const index: number | undefined = getGovActionIdProposalHash(getGovProposalId('00'.repeat(32), 256))?.index",
    "// @ts-expect-error a caller must select a known network",
    "isEnterpriseAddress(encoded, 'other')"
  ]

  for (const file of [ 'consumer.mts', 'consumer.cts' ]) {

    await writeFile(join(scratch, file), consumer.join('\n'))
  }

  execFileSync('tsc', [ '--ignoreConfig', '--noEmit', '--strict', '--module', 'NodeNext', '--target', 'ES2022', '--types', 'node', 'consumer.mts', 'consumer.cts' ],
    { cwd: scratch, stdio: 'inherit' })

  console.log('Verified the packed address library in ESM, CommonJS and TypeScript.')
}

finally {

  await rm(scratch, { recursive: true, force: true })
}
