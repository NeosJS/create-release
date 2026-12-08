import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ENTRY = path.join(ROOT, 'index.js')

/**
 * 在临时目录搭建与 npm create 一致的 node_modules 结构:
 *   node_modules/@neosjs/create-release/index.js
 *   node_modules/@neosjs/release/{package.json, bin}
 */
function setupSandbox(t, { releaseScript, bin = { release: 'dist/release.js' } }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neos-create-release-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const wrapperDir = path.join(root, 'node_modules', '@neosjs', 'create-release')
  const releaseDir = path.join(root, 'node_modules', '@neosjs', 'release')
  fs.mkdirSync(wrapperDir, { recursive: true })
  fs.mkdirSync(path.join(releaseDir, 'dist'), { recursive: true })

  const wrapper = path.join(wrapperDir, 'index.js')
  fs.copyFileSync(ENTRY, wrapper)
  fs.writeFileSync(path.join(wrapperDir, 'package.json'), JSON.stringify({ name: '@neosjs/create-release', type: 'module' }))

  fs.writeFileSync(path.join(releaseDir, 'package.json'), JSON.stringify({
    name: '@neosjs/release',
    type: 'module',
    exports: { './package.json': './package.json' },
    ...(bin ? { bin } : {})
  }))

  const binPath = typeof bin === 'string' ? bin : bin?.release
  if (binPath) {
    fs.writeFileSync(path.join(releaseDir, binPath), releaseScript)
  }

  return { root, wrapper }
}

describe('@neosjs/create-release 转发入口', () => {
  it('原样转发参数给 @neosjs/release --init, 剥掉最前面的 --', (t) => {
    const { root, wrapper } = setupSandbox(t, {
      releaseScript: 'process.stdout.write(JSON.stringify(process.argv.slice(2)))\n'
    })

    const direct = spawnSync(process.execPath, [wrapper, '--npm', '--github', '-y'], { cwd: root, encoding: 'utf8' })
    assert.equal(direct.status, 0, direct.stderr)
    assert.deepEqual(JSON.parse(direct.stdout), ['--init', '--npm', '--github', '-y'])

    const withSeparator = spawnSync(process.execPath, [wrapper, '--', '--format', 'ts', '--dir', 'app'], { cwd: root, encoding: 'utf8' })
    assert.equal(withSeparator.status, 0, withSeparator.stderr)
    assert.deepEqual(JSON.parse(withSeparator.stdout), ['--init', '--format', 'ts', '--dir', 'app'])

    const empty = spawnSync(process.execPath, [wrapper], { cwd: root, encoding: 'utf8' })
    assert.equal(empty.status, 0, empty.stderr)
    assert.deepEqual(JSON.parse(empty.stdout), ['--init'])
  })

  it('原样传递子进程的退出码与字符串形式的 bin', (t) => {
    const { root, wrapper } = setupSandbox(t, {
      bin: 'dist/release.js',
      releaseScript: 'process.exit(Number(process.env.TEST_EXIT_CODE ?? 0))\n'
    })

    for (const code of [0, 1, 130]) {
      const result = spawnSync(process.execPath, [wrapper], {
        cwd: root,
        env: { ...process.env, TEST_EXIT_CODE: String(code) },
        encoding: 'utf8'
      })
      assert.equal(result.status, code)
    }
  })

  it('缺少 bin 字段时以退出码 1 报错', (t) => {
    const { root, wrapper } = setupSandbox(t, { bin: null, releaseScript: '' })
    const result = spawnSync(process.execPath, [wrapper], { cwd: root, encoding: 'utf8' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /missing a bin entry/)
  })

  it('非终端场景下把 SIGTERM 转发给子进程并等待子进程退出', async (t) => {
    const { root, wrapper } = setupSandbox(t, {
      releaseScript: [
        'import fs from "node:fs"',
        'process.on("SIGTERM", () => {',
        '  fs.writeFileSync("cleaned", "yes")',
        '  setTimeout(() => process.exit(143), 50)',
        '})',
        'fs.writeFileSync("ready", String(process.pid))',
        'setInterval(() => {}, 1000)'
      ].join('\n')
    })

    const child = spawn(process.execPath, [wrapper], { cwd: root, stdio: 'pipe' })
    const readyFile = path.join(root, 'ready')
    const deadline = Date.now() + 5000
    while (!fs.existsSync(readyFile) && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    assert.ok(fs.existsSync(readyFile), '子进程未启动')

    child.kill('SIGTERM')
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject)
      child.on('exit', resolve)
    })

    assert.equal(code, 143)
    assert.equal(fs.readFileSync(path.join(root, 'cleaned'), 'utf8'), 'yes')
  })
})
