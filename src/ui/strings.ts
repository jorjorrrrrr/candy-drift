// Every word on screen lives here.
export const EN_NAME = 'Candy Drift'; // the English name, in this one place only
export const VERSION = '1.1.0';
export const S = {
  title: '糖霜漂漂', start: '开始', loading: '正在挤糖霜…', solo: '单人玩', soloSub: '和 7 个甜点比赛', friends: '和朋友玩', friendsSub: '最多 4 个人', settings: '设置', skip: '跳过', back: '返回', ok: '好', save: '存好了',
  nameAsk: '你叫什么名字？', nameHint: '最多 30 个字，不填就用角色的名字', next: '下一步',
  open: '开房间', join: '进房间', codeAsk: '输入朋友的房间码', roomCode: '房间码', share: '把链接传给朋友', copied: '链接复制好了', waiting: '等朋友进来…', begin: '开始选角', hostTip: '开房的人最好用电脑，或连着 Wi-Fi 的新手机', ip: '玩家之间会直接连线，技术上看得到彼此的网络地址（IP）', kick: '请他离开', kicked: '房主请你离开了这个房间', leave: '离开', you: '你', host: '房主', newbie: '新手', bot: '电脑', connecting: '正在连到朋友…', waitNext: '这一局已经开始了，下一局就轮到你', waitHost: '等房主按开始…',
  full: '这个房间已经满 4 个人了', noRoom: '找不到这个房间，看看房间码有没有打错', version: '你和房主的游戏版本不一样，刷新一下再进来', refresh: '刷新', netFail: '连不上。可以试这三个办法：', netTips: ['换一个人开房间', '换一个 Wi-Fi', '大家连同一个 Wi-Fi'], retry: '再试一次', netDown: '现在连不上配对服务器，等一下再试，或先单人玩',
  pick: '选一个甜点', pickTurn: (n: string) => `轮到 ${n} 选`, yourTurn: '轮到你选！', go: '出发！', taken: (n: string) => `${n} 选了`, lap: '圈', last: '最后一圈！', best: '最快圈', goShout: '冲！', only: (s: string) => `只差 ${s} 秒`, finish: '到终点啦！', place: (n: number) => `第 ${n} 名`,
  again: '再来一局', newCup: '再来一杯', home: '回主画面', image: '存成图片', points: '积分', race: (n: number) => `第 ${n} 局，共 4 局`, champion: '总冠军', cupDone: '四局打完，总冠军是', watch: (n: string) => `正在看 ${n}`, watchTip: '点一下换人', hostAgain: '等房主按再来一局…', notDone: '没到终点',
  paused: '休息一下', lostKeys: '点一下这里继续', lostWhy: '刚才点到别的地方了，游戏收不到按键', saved: '棉花云送你回来', resume: '继续', quit: '不玩了', recal: '重新校准倾斜', hostAway: '房主离开了一下，等他回来…', settled: '房主没有回来，就按现在的名次结算', hostGone: '房主离开了', back3: '回来啦，准备继续',
  steerBy: '手机怎么转弯', tilt: '倾斜手机', thumb: '左手滑动', sense: '灵敏度', vols: ['关', '小', '中', '大'], senses: ['慢', '中', '快'], pic: '画质', pics: ['自动', '高', '中', '低'], shakeCam: '镜头会晃动和拉远', on: '开', off: '关', music: '音乐', sfx: '音效', redo: '再玩一次教学', name: '名字', addHome: '想要全屏：点浏览器的「分享」，再选「添加到主屏幕」，从那里打开。', fast: '个人最快圈',
  turn: '把手机横过来', turned: '横好了', tiltOff: '收不到倾斜，改成左手滑动转弯', offline: '断线了，正在接回去…', aiDrives: '电脑先帮你开着',
  t1: '转弯', t1Tilt: '像方向盘一样歪手机', t1Pad: '左手拇指左右滑', t1Key: '按 A 和 D，或 ← 和 →', gasHold: '右手按住往前跑', gasKey: '同时按住 W 或 ↑', t2: '漂移', t2Hold: '转弯时，左手按住', t2Pad: '转弯时，右手按住', t2Key: '转弯时按住空格', t2Go: '变色了，松手！', t3: '丢道具', t3Hold: '左手快速往上划', t3Pad: '右手快速往上划', t3Key: '按 E', tDone: '你会了！',
  hDrift: '按住左边漂移', hDriftPad: '按住右边漂移', hDriftKey: '按住空格漂移', hRelease: '松手冲！', hGas: '按住右边往前', hGasKey: '按住 W 或 ↑ 往前',
  items: ['', '泡泡糖', '棉花云', '跳跳糖冲刺', '换位糖果'], ups: ['', '丢到前面', '罩住前车', '往前冲', '换到前面'], downs: ['', '放在后面', '留一团云', '撒下糖粒', '套上护盾'],
  chars: ['晃晃', '马卡', '呛呛', '棉墩', '圈圈', '淋淋', '噼啪', '阿拽'], kinds: ['布丁', '马卡龙', '辣椒糖', '棉花糖', '甜甜圈', '冰淇淋', '跳跳糖', '巧克力'],
  moods: ['胆小，但不服输', '爱耍酷，话很少', '一点就炸', '慢半拍，永远淡定', '热心的话痨', '爱漂亮，最怕热', '精力过剩，坐不住', '很拽，输了说是让你的'],
  perks: ['样样都行，适合新手', '漂移满得最快', '直路最快，弯难控制', '最重，谁也撞不动', '转弯最灵活', '中招后最快恢复', '起步最快，但很轻', '金色冲刺最久'],
  titles: { last: '最后一秒超车', drift: '漂移王', swapped: (n: number) => `被换位 ${n} 次的倒霉蛋`, prank: '甜蜜捣蛋鬼', shield: '护盾大师', rise: '绝地翻盘', pads: '糖浆冲浪手', dive: '跳水冠军', wall: '奶油墙收藏家', lead: '一路领先', pass: (n: number) => `超车 ${n} 次`, calm: '稳稳到终点', brave: '最勇敢的甜点' },
};
