# 糖霜漂漂 Candy Drift

打开网页就能玩的 3D 甜点赛车：三张地图，单人或最多 8 位好友同场，手机倾斜转向，电脑用键盘。

**开始玩：** https://jorjorrrrrr.github.io/candy-drift/

| 动作 | 手机（横着拿） | 电脑 |
| --- | --- | --- |
| 转弯 | 左右倾斜（设置里可改成左手滑动） | A / D 或 ← / → |
| 油门 | 右手按住 | W 或 ↑（两套键随时都能用） |
| 漂移 | 转弯时左手按住，变色后松手冲出去 | 空格 |
| 道具 | 左手快速往上划 / 往下划 | E / Q |

## 给写程序的人

```
npm install
npm run dev         # 本机玩
npm run build       # 正式版，输出到 dist/
npm test            # 规则随机测试（R1–R12 各 1 万组）和整局模拟
npm run test:web    # 用浏览器自动玩（P1–P11），会自己开本机的配对服务器
npm run rules       # 重新证明 rules/Rules.dfy 并转成 JavaScript（要装 Dafny 4.11 和 z3 4.12.6）
tools/deploy.sh     # 发布到 gh-pages 分支
```

- `rules/Rules.dfy`：游戏规则，用 Dafny 证明；`src/rules/generated.js` 是转出来的，不要手改。
- `src/sim/`：赛道、手感、电脑车手、一局比赛。手感数字都在 `kin.ts`。
- `src/render/`、`src/audio/`：画面和声音全部由程序生成，没有外部图片、模型或音档（`public/maps` 是从游戏里拍下来的地图缩图）。
- `src/net/`、`src/session.ts`：好友房间。玩家之间直接连线，没有中转服务器，不会产生费用。
- `src/ui/strings.ts`：界面文字和英文名；游戏说明在 `src/ui/help.ts`。

规格书在 `SPEC.md`。用到的开源套件见 `LICENSES.md`。
