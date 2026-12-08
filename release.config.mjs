export default {
  // 发布到 npm: 用 pnpm 发布
  // pnpm 默认只允许在干净的 Git 工作区里发布, 而发版时版本号已经改了、还没有提交: 跳过这项检查
  // 带 scope 的包默认按私有发布: 这里声明为公开
  npm: {
    publish: true,
    publishPackageManager: 'pnpm',
    publishArgs: ['--no-git-checks', '--access', 'public']
  },
  // after:init: 发版前的检查放在这里, 此时还没有改动任何文件, 失败时无需回滚
  hooks: {
    'after:init': ['pnpm run test']
  }
}
