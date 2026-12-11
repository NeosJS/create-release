<div align="center">

<img src="https://raw.githubusercontent.com/NeosJS/resources/main/horse.svg" width="120" height="120" alt="horse">

# @neosjs/create-release

</div>

`npm create @neosjs/release` 的入口包，把参数原样转发给 [`@neosjs/release`](https://docs.neosjs.com/release/) 的 `release init`。

## 🦄 使用

在项目根目录执行：

```sh
# npm
npm create @neosjs/release@latest

# pnpm
pnpm create @neosjs/release@latest

# yarn
yarn create @neosjs/release@latest

# bun
bun create @neosjs/release@latest
```

也可以直接通过选项指定要接入的功能，加上 `-y` 跳过交互：

```sh
npm create @neosjs/release@latest -- -y --npm --github --scripts lint,test
```

如果你已经安装了 `@neosjs/release`，可以直接运行 `release init`（或 `npx @neosjs/release init`），两者行为完全一致。

完整选项与规则见 [`@neosjs/release` 命令行参考](https://docs.neosjs.com/release/cli.html#生成发版配置-release-init)。

需要 Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`。

## 📄 License

[MIT](https://opensource.org/licenses/MIT) License &copy; 2021 - PRESENT [NeosJS](https://docs.neosjs.com/)
