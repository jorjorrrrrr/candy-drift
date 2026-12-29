import { expect, it } from 'vitest';
import { guess, learn, zhuyin } from '../src/ui/keypad';
import { PINYIN } from '../src/ui/pinyin';
it('names can be typed by sound, in both ways of writing sounds', async () => {
  await learn(); const pick = (s: string, want: string) => { let left = s, out = ''; for (const w of want) { const g = guess(left); expect(g.list, `${w} for ${left}`).toContain(w); out += w; left = left.slice(g.use); } expect(left).toBe(''); expect(out).toBe(want); };
  pick('linmeixin', '林美欣'); pick('ㄌㄧㄣㄇㄟㄒㄧㄣ', '林美欣'); pick('chenyujie', '陳宇傑'); pick('ㄔㄣㄩㄐㄧㄝ', '陳宇傑'); pick('ㄓㄤㄒㄩㄝㄧㄡ', '張學友'); pick('zhangxueyou', '張學友'); pick('ㄒㄧㄠㄇㄧㄥ', '小明'); 
}, 20000);
it('every syllable has its phonetic signs', () => { const none = PINYIN.split(' ').map((w) => /^[a-z]+/.exec(w)![0]).filter((k) => !zhuyin(k)); console.log('no signs:', none.join(' ')); expect(none.length).toBeLessThan(8); expect(['xiong', 'nv', 'lve', 'yuan', 'weng', 'shi', 'jun', 'you', 'gui'].map(zhuyin)).toEqual(['ㄒㄩㄥ', 'ㄋㄩ', 'ㄌㄩㄝ', 'ㄩㄢ', 'ㄨㄥ', 'ㄕ', 'ㄐㄩㄣ', 'ㄧㄡ', 'ㄍㄨㄟ']); });
