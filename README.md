# 岛岸印社 · 三站海岸线

把 72 元的《泊舟湾》换成 58 元的《暮色屿》，为什么只省了 6 元？

解压后双击 [reference/sample.html](reference/sample.html)。先加日出岬和泊舟湾，再去掉泊舟湾、加入暮色屿。折后金额从 120 降到 106，恢复收取 8 元运费，实付变成 114 元。网页可直接离线使用。

![桌面选购与包邮明细](reference/store-1440.png)

[手机长图](reference/store-390.png) · [两轮委托](brief.md) · [素材与标注](input/) · [逐项验收](rubric.md) · [来源与授权](rights.md) · [场景区分](distinct.md)

## 发题与复验

给答题者分发 brief.md 和 input/ 即可。评审保留其余文件。成品是独立 HTML，浏览器直接执行内置 CSS、Canvas 和 JavaScript。自动复验在副本中运行，会重写两张截图和两份 JSON。首次安装测试工具需要联网。

在解压目录使用 Node.js 24.19.0，运行以下命令。

~~~sh
cd reference
npm install --no-save playwright@1.64.1
npx playwright install chromium webkit
node verify.cjs
node mutations.cjs
~~~

|委托内容|查看位置|验收编号|
|---|---|---|
|三幅画、价格和两套布局|商品区、手机与桌面截图、input/layout.md|V1–V3|
|购物袋联动、库存、清空和键盘|页头入口、商品加减键、账单|F1–F4|
|优惠及第二轮邮费|quote 函数、账单和进度提示|Q1–Q4|

[独立答案](reference/answers.csv) 以元列出全部 18 种组合。[测试结果](reference/checks.json) 依次记录 Chromium 和 WebKit 在 390×844、1440×900 的 72 次组合核对，顺序与 CSV 一致。另查封顶、换款、空格键和跳转。视觉检查按 rubric 单独执行。

[错误实现对照](reference/mutations.json) 在内存中只改包邮条件，按原版和改动版分别操作。用原价判断时 A+C 错收 106，严格大于门槛才免邮时 A+B 错收 128。
