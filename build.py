"""Render the portfolio: one card per independent project, resources nested beneath it."""
import json
from pathlib import Path
from html import escape as e
root=Path(__file__).parent
data=json.loads((root/'projects.json').read_text())
categories={c['id']:c for c in data['categories']}
number=lambda n:str(n).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))
def project_count(n):
    return 'لا مشاريع حاليًا' if n==0 else 'مشروع واحد' if n==1 else 'مشروعان' if n==2 else f'{number(n)} مشاريع' if n<=10 else f'{number(n)} مشروعًا'
def source_date(s):
    return f"آخر تحديث {s['updated']}" if s.get("updated") else f"مراجعة الشاهد {s['reviewed']}"
def source_list(sources):
    return '<ul class="sources">'+''.join(f'<li><a href="{s["url"]}" target="_blank" rel="noopener noreferrer">{e(s["title"])}<span aria-hidden="true">↗</span></a><small><bdi>{e(s.get("label",s["repo"]))}</bdi> · {source_date(s)}</small></li>' for s in sources)+'</ul>'
summary=''.join(f'<button class="category {c["color"]}" data-category="{c["id"]}" aria-pressed="false"><span class="category-number">{number(i+1)}</span><strong>{c["title"]}</strong><span>{c["description"]}</span><small>{project_count(sum(c["id"] in p["categories"] for p in data["projects"]))}<b aria-hidden="true">↙</b></small></button>' for i,c in enumerate(data['categories']))
cards=[]
for i,p in enumerate(data['projects']):
    years=sorted({s[k][:4] for s in p['sources'] for k in ['created','updated','reviewed'] if s.get(k)})
    search=e(' '.join([p['title'],p['subtitle'],p['achievement']]+[m['title'] for m in p.get('components',[])]+[s['title']+' '+s['repo'] for s in p['sources']]),quote=True)
    tags=''.join(f'<span class="tag {categories[c]["color"]}">{categories[c]["title"]}</span>' for c in p['categories'])
    components=p.get('components',[])
    if components:
        modules='<div class="components"><strong>داخل هذا المشروع</strong><p>الدروس والشروحات والأنشطة والاختبارات موارد تابعة لارتقِ، وتُحتسب معها إنجازًا واحدًا.</p><ul>'+''.join(f'<li>{e(m["title"])}</li>' for m in components)+'</ul></div>'
        evidence=''.join('<details class="resource-group"><summary>'+e(m['title'])+'</summary>'+source_list([s for s in p['sources'] if s['repo'] in m['sourceRepos']])+'</details>' for m in components)
    else:
        modules=''
        evidence=source_list(p['sources'])
    website=(f'<a class="primary project-website" href="{e(p["website"],quote=True)}" target="_blank" rel="noopener noreferrer">فتح المشروع</a>' if p.get('website') else '')
    cards.append(f'''<article class="project" id="{p['id']}" data-category="{' '.join(p['categories'])}" data-years="{' '.join(years)}" data-search="{search}"><div class="card-top"><div class="project-tags">{tags}</div><span class="index">{number(str(i+1).zfill(2))}</span></div><p class="subtitle">{p['subtitle']}</p><h3>{p['title']}</h3><p>{p['achievement']}</p>{website}{modules}<div class="benefit"><span>الفائدة المستهدفة</span><p>{p['benefit']}</p></div><details><summary>المكونات والشواهد الرقمية <span aria-hidden="true">＋</span></summary>{evidence}</details><div class="card-footer"><button class="text-button" data-open="{p['id']}">عرض بطاقة المشروع <span aria-hidden="true">←</span></button><button class="copy-mini" data-copy="{p['id']}" aria-label="نسخ إنجاز {p['title']}">نسخ لإجادة</button></div></article>''')
template=(root/'template.html').read_text()
html=template.replace('<!-- PROJECT_COUNT -->',number(len(data['projects']))).replace('<!-- CATEGORIES -->',summary).replace('<!-- PROJECTS -->','\n'.join(cards)).replace('<!-- DATA -->',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))
(root/'index.html').write_text(html)
