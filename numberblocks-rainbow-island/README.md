# 数字积木：彩虹小岛 · Rainbow Island

[打开游戏](https://fattoliu.github.io/dino-island/numberblocks-rainbow-island/)

给小朋友玩的 3D 数学小岛。轻轻拖动 3 和 4，让七块原积木重新排成彩虹 7。再试试拆分、变形和逐块数数。无需账号、安装或读完说明。

- 「一起玩」后拖动角色；拖动空白处转视角，双指捏合缩放。
- 点底部数字选择或邀请角色。「分一分」拆成两位朋友，「变一变」保持积木总数，「数一数」逐块提示。
- 音效由 Web Audio 实时合成。普通话朗读使用设备已有的本地中文语音；没有该语音时，积木动画、算式和音效照常工作。
- 这是无构建的静态目录。从仓库根目录用 `python3 -m http.server 8000` 启动后，打开 `http://localhost:8000/numberblocks-rainbow-island/`。在本目录运行 `npm test` 执行模型、算术与声音测试。

## 作品说明和依赖

这是非官方、非商业教育同人实现，与 Numberblocks 及其权利人没有合作或背书关系。Numberblocks 名称和角色属于各自权利人。本目录的角色几何、场景、界面和音效均独立制作，未包含官方模型、截图、配音或音乐。

角色与玩法参考 [Numberblocks 数学理念](https://www.blocksuniverse.tv/numberblocks/how-it-works)及 [Aardman 公开角色介绍](https://www.aardman.com/distribution/numberblocks/)。造型并不保证与原作逐像素一致。

本地运行时使用 Three.js r171，保留其 [MIT 许可证](vendor/THREE-LICENSE.txt)与源码自带版权声明。无其他打包依赖。
