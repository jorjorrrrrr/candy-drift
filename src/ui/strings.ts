// Every word on screen lives here (the rules page is in help.ts).
export const EN_NAME = 'Candy Drift'; // the English name, in this one place only
export const VERSION = '1.3.0';
export const S = {
  title: '糖霜漂漂', start: '開始遊戲', loading: '載入中…', solo: '單人模式', soloSub: '與 7 名電腦車手比賽', friends: '好友對戰', friendsSub: '最多 8 人', settings: '設定', skip: '跳過', back: '返回', ok: '確定', save: '已儲存',
  nameAsk: '輸入暱稱', nameHint: '最多 30 個字，留空則使用角色名', next: '下一步', space: '空白', padZhu: '輸入注音，再點選國字。左下角可切換拼音和英文', padZh: '輸入拼音，再點選國字。左下角可切換英文和注音', padEn: '點按字母輸入。左下角可切換注音和拼音', letters: '返回', padMore: '數字和表情',
  open: '建立房間', join: '加入房間', codeAsk: '輸入 4 位房間碼', roomCode: '房間碼', share: '分享邀請連結', copied: '連結已複製', waiting: '等待玩家加入', begin: '選擇角色', hostTip: '建議使用電腦，或連接 Wi-Fi 的手機建立房間', ip: '連線時，玩家的裝置會直接互相連接，彼此可能看到對方的 IP 位址', kick: '移出', kicked: '你已被房主移出房間', leave: '離開房間', you: '你', host: '房主', newbie: '新手', bot: '電腦', connecting: '正在連線…', waitNext: '比賽正在進行，下一局即可加入', waitHost: '等待房主開始…',
  full: '房間已滿（最多 8 人）', noRoom: '找不到該房間，請檢查房間碼', version: '遊戲版本與房主不一致，請重新整理頁面後重新加入', refresh: '重新整理', netFail: '連線失敗，可以嘗試：', netTips: ['換一個人建立房間', '切換到其他 Wi-Fi', '所有人連接同一個 Wi-Fi'], retry: '重試', netDown: '暫時無法連上伺服器，請稍後再試，或先玩單人模式',
  pick: '選擇角色', pickTurn: (n: string) => `輪到 ${n} 選擇`, yourTurn: '輪到你選擇！', go: '確定', taken: (n: string) => `${n} 已選`, lap: '圈', last: '最後一圈！', best: '最佳單圈', goShout: '出發！', only: (s: string) => `僅差 ${s} 秒`, finish: '抵達終點！', place: (n: number) => `第 ${n} 名`,
  again: '再來一局', newCup: '開始新一輪', home: '返回主選單', image: '儲存圖片', points: '積分', race: (n: number) => `第 ${n} 局 / 共 4 局`, champion: '總冠軍', cupDone: '四局結束，總冠軍是', watch: (n: string) => `正在觀戰：${n}`, watchTip: '點擊切換車手', hostAgain: '等待房主開始下一局…', notDone: '未完成',
  paused: '遊戲暫停', lostKeys: '點擊繼續遊戲', lostWhy: '你剛才切換到了其他視窗，點擊後即可繼續操作', saved: '已返回賽道', resume: '繼續遊戲', quit: '退出比賽', recal: '重新校準傾斜', hostAway: '房主暫時離開，正在等待他回來…', settled: '房主未返回，依目前名次結算', hostGone: '房主已離開', back3: '即將繼續比賽',
  steerBy: '轉向方式', tilt: '傾斜手機', thumb: '滑動螢幕', sense: '轉向靈敏度', vols: ['關', '小', '中', '大'], senses: ['低', '中', '高'], pic: '畫質', pics: ['自動', '高', '中', '低'], shakeCam: '鏡頭晃動效果', on: '開', off: '關', music: '音樂', sfx: '音效', redo: '重玩教學', name: '暱稱', addHome: '全螢幕遊玩：點擊瀏覽器的「分享」，選擇「加入主畫面」，再從主畫面開啟。', fast: '最佳單圈',
  turn: '請將手機橫放', turned: '已橫放', tiltOff: '無法讀取手機傾斜，已切換為滑動轉向', offline: '連線中斷，正在重新連線…', aiDrives: '電腦正在代替你駕駛',
  t1: '轉向', t1Tilt: '左右傾斜手機', t1Pad: '左手拇指左右滑動', t1Key: '按 A、D 鍵，或 ←、→ 鍵', gasHold: '按住螢幕右側加速', gasKey: '同時按住 W 或 ↑ 鍵加速', t2: '漂移', t2Hold: '轉彎時按住螢幕左側', t2Pad: '轉彎時按住螢幕右側', t2Key: '轉彎時按住空白鍵', t2Go: '顏色變了，放開加速！', t3: '使用道具', t3Hold: '在螢幕左側向上滑', t3Pad: '在螢幕右側向上滑', t3Key: '按 E 鍵', tDone: '教學完成！',
  hDrift: '按住左側漂移', hDriftPad: '按住右側漂移', hDriftKey: '按住空白鍵漂移', hRelease: '放開加速！', hGas: '按住右側加速', hGasKey: '按住 W 或 ↑ 鍵加速',
  items: ['', '泡泡糖', '棉花雲', '跳跳糖', '換位糖果'], ups: ['', '向前發射', '遮擋前車視線', '加速衝刺', '與前車換位'], downs: ['', '放在身後', '在身後留下雲霧', '在身後撒糖粒', '獲得護盾'],
  help: '遊戲說明', maps: ['草莓蛋糕山', '巧克力工廠', '冰淇淋雪山', '地圖輪替'], mapShort: ['蛋糕山', '巧克力', '雪山', '輪替'], mapNote: ['難度：簡單。彎道寬闊，適合新手', '難度：中等。注意躲避巧克力瀑布', '難度：困難。急彎、冰面和汽水噴泉', '每局自動更換地圖'], pickMap: '選擇地圖', otherMap: '更換地圖', building: (n: string) => `正在載入：${n}`,
  fill: '電腦車手', botsOn: '補滿 8 輛', botsOff: '不加入', botsNote: (n: number) => (n > 0 ? `將加入 ${n} 名電腦車手` : '玩家已滿 8 人，不需要電腦車手'), noBotsNote: (n: number) => `僅 ${n} 名玩家參賽`, lonely: '目前只有你一人，開始後仍會加入電腦車手', count: (n: number) => `玩家 ${n} / 8`,
  chars: ['晃晃', '馬卡', '嗆嗆', '棉墩', '圈圈', '淋淋', '噼啪', '阿拽'], kinds: ['布丁', '馬卡龍', '辣椒糖', '棉花糖', '甜甜圈', '冰淇淋', '跳跳糖', '巧克力'],
  moods: ['膽小，但從不服輸', '愛耍酷，話不多', '脾氣火爆，一點就著', '慢性子，永遠淡定', '熱心腸，話特別多', '愛漂亮，最怕熱', '精力旺盛，坐不住', '嘴硬，輸了也不承認'],
  perks: ['能力均衡，適合新手', '漂移蓄力最快', '直線速度最快，轉向較難', '車身最重，不易被撞開', '轉向最靈活', '受到攻擊後恢復最快', '起步最快，但車身較輕', '金色加速持續最久'],
  titles: { last: '最後一秒超車', drift: '漂移之王', swapped: (n: number) => `被換位 ${n} 次`, prank: '搗蛋大王', shield: '護盾大師', rise: '絕地翻盤', pads: '加速帶高手', dive: '墜落冠軍', wall: '撞牆冠軍', lead: '一路領先', pass: (n: number) => `超車 ${n} 次`, calm: '穩健完賽', brave: '永不放棄' },
};
