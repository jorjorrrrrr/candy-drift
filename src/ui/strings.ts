// Every word on screen lives here (the rules page is in help.ts).
export const EN_NAME = 'Candy Drift'; // the English name, in this one place only
export const VERSION = '1.2.0';
export const S = {
  title: '糖霜漂漂', start: '开始游戏', loading: '加载中…', solo: '单人模式', soloSub: '与 7 名电脑车手比赛', friends: '好友对战', friendsSub: '最多 8 人', settings: '设置', skip: '跳过', back: '返回', ok: '确定', save: '已保存',
  nameAsk: '输入昵称', nameHint: '最多 30 个字，留空则使用角色名', next: '下一步',
  open: '创建房间', join: '加入房间', codeAsk: '输入 4 位房间码', roomCode: '房间码', share: '分享邀请链接', copied: '链接已复制', waiting: '等待玩家加入', begin: '选择角色', hostTip: '建议使用电脑，或连接 Wi-Fi 的手机创建房间', ip: '联机时玩家之间直接连接，彼此可能看到对方的 IP 地址', kick: '移出', kicked: '你已被房主移出房间', leave: '离开房间', you: '你', host: '房主', newbie: '新手', bot: '电脑', connecting: '正在连接…', waitNext: '比赛正在进行，下一局即可加入', waitHost: '等待房主开始…',
  full: '房间已满（最多 8 人）', noRoom: '找不到该房间，请检查房间码', version: '游戏版本与房主不一致，请刷新页面后重新加入', refresh: '刷新', netFail: '连接失败，可以尝试：', netTips: ['换一个人创建房间', '切换到其他 Wi-Fi', '所有人连接同一个 Wi-Fi'], retry: '重试', netDown: '暂时无法连接服务器，请稍后再试，或先玩单人模式',
  pick: '选择角色', pickTurn: (n: string) => `轮到 ${n} 选择`, yourTurn: '轮到你选择！', go: '确定', taken: (n: string) => `${n} 已选`, lap: '圈', last: '最后一圈！', best: '最佳圈速', goShout: '出发！', only: (s: string) => `仅差 ${s} 秒`, finish: '抵达终点！', place: (n: number) => `第 ${n} 名`,
  again: '再来一局', newCup: '开始新一轮', home: '返回主菜单', image: '保存图片', points: '积分', race: (n: number) => `第 ${n} 局 / 共 4 局`, champion: '总冠军', cupDone: '四局结束，总冠军是', watch: (n: string) => `正在观战：${n}`, watchTip: '点击切换车手', hostAgain: '等待房主开始下一局…', notDone: '未完成',
  paused: '游戏暂停', lostKeys: '点击继续游戏', lostWhy: '你刚才切换到了其他窗口，点击后即可继续操作', saved: '已返回赛道', resume: '继续游戏', quit: '退出比赛', recal: '重新校准倾斜', hostAway: '房主暂时离开，等待重新连接…', settled: '房主未返回，按当前名次结算', hostGone: '房主已离开', back3: '即将继续比赛',
  steerBy: '转向方式', tilt: '倾斜手机', thumb: '滑动屏幕', sense: '转向灵敏度', vols: ['关', '小', '中', '大'], senses: ['低', '中', '高'], pic: '画质', pics: ['自动', '高', '中', '低'], shakeCam: '镜头晃动效果', on: '开', off: '关', music: '音乐', sfx: '音效', redo: '重玩教程', name: '昵称', addHome: '全屏游玩：点击浏览器的「分享」，选择「添加到主屏幕」，再从主屏幕打开。', fast: '最佳圈速',
  turn: '请将手机横放', turned: '已横放', tiltOff: '无法读取手机倾斜，已切换为滑动转向', offline: '连接中断，正在重新连接…', aiDrives: '电脑正在代替你驾驶',
  t1: '转向', t1Tilt: '左右倾斜手机', t1Pad: '左手拇指左右滑动', t1Key: '按 A、D 键，或 ←、→ 键', gasHold: '按住屏幕右侧加速', gasKey: '同时按住 W 或 ↑ 键加速', t2: '漂移', t2Hold: '转弯时按住屏幕左侧', t2Pad: '转弯时按住屏幕右侧', t2Key: '转弯时按住空格键', t2Go: '颜色变了，松开加速！', t3: '使用道具', t3Hold: '在屏幕左侧向上滑', t3Pad: '在屏幕右侧向上滑', t3Key: '按 E 键', tDone: '教程完成！',
  hDrift: '按住左侧漂移', hDriftPad: '按住右侧漂移', hDriftKey: '按住空格键漂移', hRelease: '松开加速！', hGas: '按住右侧加速', hGasKey: '按住 W 或 ↑ 键加速',
  items: ['', '泡泡糖', '棉花云', '跳跳糖', '换位糖果'], ups: ['', '向前发射', '遮挡前车视线', '加速冲刺', '与前车换位'], downs: ['', '放在身后', '在身后留下云雾', '在身后撒糖粒', '获得护盾'],
  help: '游戏说明', maps: ['草莓蛋糕山', '巧克力工厂', '冰淇淋雪山', '地图轮换'], mapShort: ['蛋糕山', '巧克力', '雪山', '轮换'], mapNote: ['难度：简单。弯道宽阔，适合新手', '难度：中等。注意躲避巧克力瀑布', '难度：困难。急弯、冰面和汽水喷泉', '每局自动更换地图'], pickMap: '选择地图', otherMap: '更换地图', building: (n: string) => `正在加载：${n}`,
  fill: '电脑车手', botsOn: '补满 8 辆', botsOff: '不加入', botsNote: (n: number) => (n > 0 ? `将加入 ${n} 名电脑车手` : '玩家已满 8 人，无需电脑车手'), noBotsNote: (n: number) => `仅 ${n} 名玩家参赛`, lonely: '目前只有你一人，开始后仍会加入电脑车手', count: (n: number) => `玩家 ${n} / 8`,
  chars: ['晃晃', '马卡', '呛呛', '棉墩', '圈圈', '淋淋', '噼啪', '阿拽'], kinds: ['布丁', '马卡龙', '辣椒糖', '棉花糖', '甜甜圈', '冰淇淋', '跳跳糖', '巧克力'],
  moods: ['胆小，但从不服输', '爱耍酷，话不多', '脾气火爆，一点就着', '慢性子，永远淡定', '热心肠，话特别多', '爱漂亮，最怕热', '精力旺盛，坐不住', '嘴硬，输了也不承认'],
  perks: ['能力均衡，适合新手', '漂移蓄力最快', '直线速度最快，转向较难', '车身最重，不易被撞开', '转向最灵活', '受到攻击后恢复最快', '起步最快，但车身较轻', '金色加速持续最久'],
  titles: { last: '最后一秒超车', drift: '漂移之王', swapped: (n: number) => `被换位 ${n} 次`, prank: '捣蛋大王', shield: '护盾大师', rise: '绝地翻盘', pads: '加速带高手', dive: '坠落冠军', wall: '撞墙冠军', lead: '一路领先', pass: (n: number) => `超车 ${n} 次`, calm: '稳健完赛', brave: '永不放弃' },
};
