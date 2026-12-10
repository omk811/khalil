"""Render the public portfolio from reviewed project metadata (standard library only)."""
import json
from pathlib import Path
from html import escape as e
root = Path(__file__).parent
data = json.loads((root/'projects.json').read_text())
categories = {c['id']: c for c in data['categories']}
number = lambda n: str(n).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))
summary = ''.join(f'''<button class="category {c['color']}" data-category="{c['id']}" aria-pressed="false"><span class="category-number">{number(i+1)}</span><strong>{c['title']}</strong><span>{c['description']}</span><small>{number(sum(p['category']==c['id'] for p in data['projects']))} إنجازات <b aria-hidden="true">↙</b></small></button>''' for i,c in enumerate(data['categories']))
cards=[]
for i,p in enumerate(data['projects']):
    sources=''.join(f'''<li><a href="{s['url']}" target="_blank" rel="noopener noreferrer">{e(s['title'])}<span aria-hidden="true">↗</span></a><small><bdi>{s['repo']}</bdi> · آخر تحديث {s['updated']}{' · '+s['note'] if s.get('note') else ''}</small></li>''' for s in p['sources'])
    years=sorted({s[k][:4] for s in p['sources'] for k in ['created','updated']})
    search=e(' '.join([p['title'],p['subtitle'],p['achievement']]+[s['title']+' '+s['repo'] for s in p['sources']]), quote=True)
    c=categories[p['category']]
    cards.append(f'''<article class="project" id="{p['id']}" data-category="{p['category']}" data-years="{' '.join(years)}" data-search="{search}"><div class="card-top"><span class="tag {c['color']}">{c['title']}</span><span class="index">{number(str(i+1).zfill(2))}</span></div><p class="subtitle">{p['subtitle']}</p><h3>{p['title']}</h3><p>{p['achievement']}</p><div class="benefit"><span>الفائدة المستهدفة</span><p>{p['benefit']}</p></div><details><summary>{number(len(p['sources']))} شواهد من GitHub <span aria-hidden="true">＋</span></summary><ul class="sources">{sources}</ul></details><div class="card-footer"><button class="text-button" data-open="{p['id']}">عرض بطاقة الإنجاز <span aria-hidden="true">←</span></button><button class="copy-mini" data-copy="{p['id']}" aria-label="نسخ إنجاز {p['title']}">نسخ لإجادة</button></div></article>''')
template=(root/'template.html').read_text()
html=template.replace('<!-- CATEGORIES -->',summary).replace('<!-- PROJECTS -->','\n'.join(cards)).replace('<!-- DATA -->',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))
(root/'index.html').write_text(html)
