"""외국어 페이지(en·ja·zh-cn)의 검색 노출을 끄고 켠다.
python3 tools/locale_index.py off   # 검색에서 빼기
python3 tools/locale_index.py on    # 다시 넣기
페이지 자체는 지우지 않으며, 되돌릴 자료는 content/locale-paused.json 에 보관한다."""
import json,re,sys
from pathlib import Path
R=Path(__file__).resolve().parents[1];S=R/'content/locale-paused.json';M=R/'content/search-intent-metadata.json';X=R/'sitemap.xml'
B='https://japulse.com/';FR=re.compile(r'^https://japulse\.com/(en|ja|zh-cn)/')
ALT=re.compile(r'<link\b[^>]*hreflang="(?:en|ja|zh-CN)"[^>]*>');XA=re.compile(r'<xhtml:link\b[^>]*hreflang="(?:en|ja|zh-CN)"[^>]*/>')
page=lambda u:R/u.removeprefix(B)/'index.html'
def put(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def robots(u,a,b):
    p=page(u);s=p.read_text();n,c=re.subn(r'(<meta name="robots" content=")'+a+',',r'\g<1>'+b+',',s,count=1);assert c==1,u;p.write_text(n)
def off():
    assert not S.exists(),'이미 꺼져 있음'
    x=X.read_text();rows=json.loads(M.read_text());st=dict(urls=[],blocks={},alts={},order=[r['url'] for r in rows],rows=[r for r in rows if FR.match(r['url'])])
    def f(m):
        u=re.search('<loc>(.*?)</loc>',m[0])[1]
        if FR.match(u):st['urls'].append(u);st['blocks'][u]=m[0];return ''
        return XA.sub('',m[0])
    x=re.sub(r'<url>[\s\S]*?</url>\n?',f,x);X.write_text(x)
    for u in st['urls']:robots(u,'index','noindex')
    for u in re.findall('<loc>(.*?)</loc>',x):
        p=page(u);s=p.read_text();a=ALT.findall(s)
        if a:st['alts'][u]=a;p.write_text(ALT.sub('',s))
    put(M,[r for r in rows if not FR.match(r['url'])]);put(S,st);print('OFF',len(st['urls']),'외국어 페이지 noindex')
def on():
    st=json.loads(S.read_text());x=X.read_text()
    for u in st['urls']:robots(u,'noindex','index')
    for u,a in st['alts'].items():
        p=page(u);s=p.read_text();s=re.sub(r'(<link\b[^>]*hreflang="ko"[^>]*>)',lambda m:m[1]+''.join(a),s,count=1);p.write_text(s)
        xs=''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{h}" />' for l,h in (re.search(r'hreflang="([^"]+)" href="([^"]+)"',i).groups() for i in a))
        x=x.replace(f'<xhtml:link rel="alternate" hreflang="ko" href="{u}" /><xhtml:link rel="alternate" hreflang="x-default"',f'<xhtml:link rel="alternate" hreflang="ko" href="{u}" />{xs}<xhtml:link rel="alternate" hreflang="x-default"')
    X.write_text(x.replace('</urlset>',''.join(st['blocks'].values())+'</urlset>'))
    rows={r['url']:r for r in json.loads(M.read_text())+st['rows']};o=st['order'];put(M,[rows[u] for u in o if u in rows]+[r for u,r in rows.items() if u not in o])
    S.unlink();print('ON',len(st['urls']))
{'off':off,'on':on}[sys.argv[1]]()
