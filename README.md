# BlindBid · 密封报价拍卖

参与者先交相同保证金和承诺哈希，截止后出示报价凭证。合约验证报价、确定赢家并计算各方可提款额。

[English guide](docs/guide.en.md) · [新手指南](docs/guide.md) · [普通话演示 01:04](docs/demo.mp4) · [独立配音](docs/demo.zh.m4a) · [English subtitles](docs/demo.en.srt) · [中文字幕](docs/demo.zh.srt) · [路演 PPT](docs/BlindBid.pptx)

界面默认英文。点击右上角「中文」进入中文版，点击「EN」切回英文，浏览器会记住选择。点击「Watch demo」或「中文演示」播放带普通话合成配音和中英字幕的实录。小屏幕上可使用播放图标。

![密封报价拍卖的本地操作界面](docs/preview.png)

## 本地运行

先下载并完整解压项目，再从仓库根目录启动。只需要这个仓库。

| 平台 | 双击文件 | 在仓库目录中执行的等效命令 |
| --- | --- | --- |
| macOS（Apple 芯片或 Intel） | [start-mac.command](start-mac.command) | `bash ./start-mac.command` |
| Windows 10/11 x64 | [start-windows.bat](start-windows.bat) | `.\start-windows.bat` |

首次启动请保持联网。脚本优先使用已有的 Node.js 22+ 和 npm。缺少可用版本时，脚本会下载 [Node.js 官方便携包](https://nodejs.org/dist/v24.24.0/)，核对 SHA-256，再解压到项目的 `.runtime/`。项目依赖和适配本机的 Anvil 由 npm 安装，无需管理员权限或全局安装 Foundry。Vyper 合约已经编译好，运行时不需要 Python、钱包或真实资金。

启动完成后会自动打开 [本地应用](http://127.0.0.1:4314)。请保持终端窗口开启，按 **Ctrl+C** 停止。再次启动会复用依赖和本地链数据。如果应用已经启动，双击只会再次打开页面。

- 如果 Mac 解压后丢失执行权限，可在项目目录里执行 `bash ./start-mac.command`，或用 `chmod +x start-mac.command` 恢复双击。
- 如果 Windows 提示下载或解压失败，请检查目录写入权限和网络，也可以安装 [Node.js 22+ x64](https://nodejs.org/) 后重试。路径建议简短。
- 已有 Node.js 22+ 和 npm 时，两种系统也可以直接运行 `npm run demo`。手动安装和构建仍支持 `npm ci` 后执行 `npm start`。需要禁用自动打开页面时，设置环境变量 `DEMO_OPEN=0`。

### 首页与动效

首页可直接进入操作，或点击“中文演示”播放普通话讲解。点击左上角的项目名可返回首页。首页右下角可以暂停动效，浏览器会记住选择。系统开启减少动态效果时，页面采用静态模式。

主视觉、标题字体和演示视频随项目分发。主视觉为项目定制的 AI 生成图，光效由 Canvas 实时绘制。字体授权文件随字体保存在 [web/assets](web/assets/)。

### 第一次体验

林舟创建拍卖，小满报 68，阿岚报 85。各自备份凭证后快进。两人分别揭标，再快进并结算。卖家、赢家和另一位竞拍人可分别取回 85、15、100 个单位。

**使用范围**　每人保证金为 100 单位，未揭标扣 1 单位给卖家，无有效报价则流拍。快进影响所有拍卖。请保存报价凭证。合约不托管实物。

### 架构

- 前端位于 `web/`，由 React 和 esbuild 构建。右上角三个测试账户可以自由切换。详情页的刷新按钮可读取另一个窗口提交的最新结果。
- 后端位于 `server/`，只监听本机，使用 viem 调用独立 Anvil 实例。发起交易后等待回执，按顺序处理请求。链状态默认保存在 `.local/`，已排除出 Git。
- 合约源码位于 `contracts/`，编译产物随仓库一起提交。web/digest.js 与合约一起绑定链 ID、合约地址、场次、账户、报价和 32 字节随机数。每个单位为 0.001 测试 ETH。相同最高价按揭标顺序决定。

后端接受同源 JSON 请求。下面的只读请求返回账户、余额、合约地址和最新列表。较大的整数用字符串传输，避免 JavaScript 丢失精度。

```sh
curl http://127.0.0.1:4314/api -H 'Content-Type: application/json' \
  -d '{"actor":0,"action":"state","args":[]}'
```

业务动作包括 `create / commit / reveal / settle / withdraw / skip`，参数顺序可查阅 [服务实现](server/project.mjs)。演示账户由本机服务代发交易，账户编号不代表身份验证。切换账户不会隔离浏览器存储。复制的页面链接仅在运行该项目的本机有效。

## 测试与重新编译

```sh
npm test
```

测试使用临时数据目录和新启动的本地链。若需修改合约，请在独立 Python 环境中安装编译器，或将环境变量 `VYPER` 指向已有的 0.4.3 可执行文件。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install vyper==0.4.3
npm run compile
node scripts/compile.mjs --check
npm test
```

修改合约后应使用新数据目录部署。可以用 `DATA_DIR=.local/session-2 PORT=4414 npm start` 启动独立演示，原数据不会被覆盖。端口改变后浏览器本地存储也会变化，需事先保留密钥或报价凭证。不要让两个服务共用一个数据目录。

本仓库是未审计的黑客松原型，只面向本机测试资产。请勿暴露服务端口、存入真实资金或写入敏感内容。合约演示不需要连接任何公共链。

[技术参考](https://docs.vyperlang.org/en/stable/vyper-by-example.html) · [Vyper 文档](https://docs.vyperlang.org/en/stable/)
