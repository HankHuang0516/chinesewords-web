import re
CN = '零一二三四五六七八九'
YA = 'ㄧㄩㄚㄛㄜ'

def cn(n):
    if n == 0:
        return '零'

    def four(k):
        o = ''
        z = False
        for v, u in ((1000, '千'), (100, '百'), (10, '十'), (1, '')):
            d = k // v
            k %= v
            if d:
                o += ('零' if z else '') + CN[d] + u
                z = False
            elif o:
                z = True
        return o
    o = ''
    low = False
    for v, u in ((10 ** 8, '億'), (10 ** 4, '萬'), (1, '')):
        d = n // v
        n %= v
        if d:
            o += ('零' if o and (d < 1000 or low) else '') + four(d) + u
            low = False
        elif o:
            low = True
    return re.sub('^一十', '十', o)

def texts(h):
    f = lambda m: cn(int(m.group())) if len(m.group()) <= 12 and (len(m.group()) == 1 or m.group()[0] != '0') else ''.join((CN[int(c)] for c in m.group()))
    h = h.replace('隻好', '只好')
    h = re.sub('(?<=\\d),(?=\\d{3})', '', h)
    a = re.sub('\\d+', f, h)
    o = [a, re.sub('二(?=[百千萬億])', '兩', a)]
    if re.search('\\d{3}', h):
        o.append(re.sub('\\d+', lambda m: ''.join((CN[int(c)] for c in m.group())) if len(m.group()) > 2 else f(m), h))
    if '有水' in h:
        o += [x.replace('有水', '游水') for x in o]
    return list(dict.fromkeys(o))

def ya(h, hz, sy):
    got = []
    for i, c in enumerate(hz):
        if c != '啊' or not i:
            continue
        z = re.sub('[˙ˊˇˋ\\s1-5]', '', sy[i - 1])
        p = hz[i - 1] + '呀'
        if z and z[-1] in YA and (p in h) and ('呀' not in hz):
            h = h.replace(p, hz[i - 1] + '啊', 1)
            got.append(hz[i - 1] + '啊')
    return (h, got)
if __name__ == '__main__':
    for n, w in ((0, '零'), (5, '五'), (10, '十'), (12, '十二'), (20, '二十'), (100, '一百'), (101, '一百零一'), (110, '一百一十'), (120, '一百二十'), (1000, '一千'), (1001, '一千零一'), (1010, '一千零一十'), (10000, '一萬'), (10005, '一萬零五'), (12000, '一萬二千'), (100000, '十萬'), (20300, '二萬零三百')):
        assert cn(n) == w, (n, cn(n), w)
    assert '兩百個' in texts('200個') and '二百個' in texts('200個')
    assert '一九四九年' in texts('1949年')
    assert '一千' in texts('1,000')
    assert ya('是你呀', list('是你啊'), ['ㄕˋ', 'ㄋㄧˇ', '˙ㄚ']) == ('是你啊', ['你啊'])
    assert ya('好呀', list('好啊'), ['ㄏㄠˇ', '˙ㄚ']) == ('好呀', [])
    assert ya('花好香呀', list('花好香啊'), ['ㄏㄨㄚ', 'ㄏㄠˇ', 'ㄒㄧㄤ', '˙ㄚ'])[1] == []
    assert ya('是他呀', list('是你啊'), ['ㄕˋ', 'ㄋㄧˇ', '˙ㄚ'])[1] == []
    assert ya('是你呀', list('是你啊'), ['ㄕ4', 'ㄋㄧ3', 'ㄚ5'])[1] == ['你啊']
    print('測試都過')
