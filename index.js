#!/usr/bin/env node

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'

const require = createRequire(import.meta.url)

/** 从依赖 @neosjs/release 的 package.json 读取命令行入口 */
const pkgPath = require.resolve('@neosjs/release/package.json')
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.release
if (!bin) {
  console.error('@neosjs/release is missing a bin entry')
  process.exit(1)
}
const entry = path.resolve(path.dirname(pkgPath), bin)

// 部分包管理器会把参数分隔用的 -- 留在最前面
const args = process.argv.slice(2)
const forwarded = args[0] === '--' ? args.slice(1) : args

const child = spawn(process.execPath, [entry, '--init', ...forwarded], { stdio: 'inherit' })

// 终端里按 Ctrl+C 时 SIGINT 已发往整个前台进程组 (包含子进程): 这里只阻止本进程提前退出, 等子进程完成清屏与清理后按它的退出码结束
// 非终端场景下 SIGINT / SIGTERM / SIGHUP 可能只发给本进程, 转发给子进程
const forward = (signal) => {
  if (signal === 'SIGINT' && process.stdin.isTTY) return
  child.kill(signal)
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, forward)

child.on('error', (error) => {
  console.error(error.message)
  process.exit(1)
})

child.on('exit', (code, signal) => {
  if (signal) process.exit(128 + (os.constants.signals[signal] ?? 1))
  process.exit(code ?? 1)
})
