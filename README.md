# 回声 · 辞达的互动 Demo

**《回声》是一次把辅助沟通工具「辞达」做成可玩 Demo 的尝试。** 如果你知道自己想说什么，却只能说出几个零碎的词，怎样才能让另一个人听懂？

[**试玩《回声》**](https://cida-echo-review-huex6k0bupq.qoder.zone/echo-game.html)　·　[**直接试用辞达工作台**](https://cida-echo-review-huex6k0bupq.qoder.zone/system.html)　·　[项目介绍](https://cida-echo-review-huex6k0bupq.qoder.zone/)

## 「别碰水」怎么变成了「碰水」？

你和同伴隔着一堵石墙。你看得见规则，只有同伴能碰到机关。每次喊话最多传过去六个字，山谷还会吞掉「别」「先」「再」这样的字。你明明想阻止同伴碰水，传到隔壁的却是一句相反的指令。

等墙角的**刻石**亮起，再试一次。它会把听见的碎片组织成几种完整的说法。你可以选一句，觉得不准就继续补几个字，等它重新刻。**选中后还能改主意，按下确认才会传给同伴。**

在第二道机关的一次线上接口实测中，刻石听见「碰水」，给出了「别碰水」和「先碰水」等候选。我们把这两句话分别传给同一场景里的同伴。

| 传过去的话 | 同伴的回应 | 同伴的动作 |
| --- | --- | --- |
| 别碰水。 | 好，不碰水。那我把花瓣吹到盘边？ | 吹开花瓣，手没有碰水 |
| 先碰水。 | 好，我先碰水。 | 伸手碰水 |

这块刻石就是游戏里的辞达。模型可以提出几种猜测，哪一种才是本意，由说话的人决定。

> 想先试试吞字规则？打开[游戏里的喊话演示](https://cida-echo-review-huex6k0bupq.qoder.zone/echo-game.html#about)，在「随便说一句话试试」里输入「别碰水」。想直接用刻石，可以在同一页点「从第三道机关开始」。单人即可体验，同伴由系统扮演。

## 换成日常对话

在[辞达工作台](https://cida-echo-review-huex6k0bupq.qoder.zone/system.html)里，输入词语、拼音或半句话就可以开始。

- **试试「水…那个 喝 妈妈 凉」**。下面这次演示里，「妈妈，我想喝凉水。」是在说自己的需要，「妈妈，帮我拿点凉水喝。」是在请对方帮忙。选一句，在本人确认区改几个字，再点「确认表达」。
- **试试 `mai shu`**。先看看「买书」和「卖书」这两种读法。换一个选择，观察后面的句子怎么变。候选都不合适时，可以点「都不对，采用原文」。

[![辞达实测画面。相同的碎片生成了说明需要和请人帮忙两种表达，等待本人选择。](docs/workbench.png)](https://cida-echo-review-huex6k0bupq.qoder.zone/system.html)

在线版会在输入停顿后把草稿提交给云端模型生成候选。游戏中的刻石也会在确认前请求候选。建议用示例文字体验，避免输入隐私信息。模型可能误解原意，具体措辞会随每次生成变化。

## 在本机运行

需要 Node.js 22 或更新版本。项目使用 Node.js 内置模块，无需安装前端依赖。

```sh
git clone https://github.com/QianMo0729/cida-echo.git
cd cida-echo
node server.mjs --local
```

打开[本机游戏](http://127.0.0.1:64125/echo-game.html)或[本机工作台](http://127.0.0.1:64125/system.html#local=1)。游戏连不上模型时会标明使用脚本，仍能继续解谜。工作台生成候选需要模型服务。

要在本机生成候选，请启动 Ollama，并在另一个终端准备默认模型。准备好后刷新页面即可。

```sh
ollama pull qwen3.5:9b
ollama pull ministral-3:3b
```

本仓库保留 Qoder 上线版的页面与推理代码。源码中的 `site-config.js` 默认请求同源 API。游戏里的「直接体验辞达系统」链接指向公开站点，若希望草稿留在本机，请使用上面的本机工作台链接，并核对「草稿处理位置」。

## 代码与验证

| 入口 | 作用 |
| --- | --- |
| [echo-game.html](echo-game.html) 和 [engine/game.mjs](engine/game.mjs) | 三道机关、喊话规则、刻石候选与同伴回应 |
| [system.html](system.html) 和 [engine/expression.mjs](engine/expression.mjs) | 拼音辨认、意图推断、表达补全、候选排序和本人确认 |
| [api.mjs](api.mjs)、[server.mjs](server.mjs) 和 [worker.mjs](worker.mjs) | 游戏与工作台共用的接口、本机预览服务和 Cloudflare Worker |

- 运行 `npm test` 执行离线测试，覆盖游戏动作、候选筛选、拼音歧义及接口校验。配置好本机模型后，可另跑 `npm run test:intent`。
- 如需提供网页中的本机体验包，用 Python 3 运行 `python3 tools/package-local.py` 生成 `downloads/cida-local.zip`。生成文件不随源码提交。
- 端口与本机模型配置见[本机启动说明](本机启动说明.txt)。自行部署前请按[部署说明](评审部署.md)配置自己的站点来源和后端地址，密钥只放在服务端。
