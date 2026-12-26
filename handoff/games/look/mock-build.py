import json, html, sys
ROOT='/Volumes/androidbuild/offload-work/world-games/'
OUT=ROOT+'handoff/games/look/'
cards=json.load(open(ROOT+'public/data/games/ark-cards.json'))
game=json.load(open(ROOT+'src/games/data/ark.json'))
Q={q['id']:q for s in game['stages'] for q in s['quests']}
ST={q['id']:s for s in game['stages'] for q in s['quests']}
def W(w,l): return w['zh' if l.startswith('zh') else l]
def verse(qid,ed,taken=()):
    c=[c for c in cards[qid][ed] if c['ref']['role']=='card'][0]; t=c['text']; out='';p=0
    for i,k in enumerate(sorted(c['takes'],key=lambda k:k['start'])):
        out+=html.escape(t[p:k['start']])+'<button class="take" aria-pressed="%s">%s</button>'%('true' if i in taken else 'false',html.escape(t[k['start']:k['end']])); p=k['end']
    return out+html.escape(t[p:]), c
ico=lambda n:'<i class="ico i-%s"></i>'%n
L={'en':dict(home='Home',read='Read',undo='Undo',build='Build',learn='Learn',quests='Quests',all='All quests',stage='Stage',length='Length',width='Width',next='Next',replay='Replay',look='Look around',again='Start again',walk='Walk inside the one you built',finished='Finished',cubit='To the cubit',gen='Genesis',placed='Applied to Width: 50 cubits wide',min='min',pick='Part',done='complete'),
   'zh':dict(home='首页',read='阅读',undo='撤销',build='建造',learn='了解',quests='任务',all='全部任务',stage='阶段',length='长',width='宽',next='下一步',replay='回放',look='四处看看',again='重新开始',walk='走进你建造的这一座',finished='完工',cubit='一肘不差',gen='创世记',placed='已用于 宽: 宽五十肘',min='分钟',pick='部件',done='完成')}
def top(l,at,stage_i,title):
    pips=''.join('<i class="%s"></i>'%('done' if i<stage_i else 'now' if i==stage_i else '') for i in range(6))
    return f'''<header class="g-top"><a class="g-sign" href="#" aria-label="{L[l]['home']}">{ico('home')}<b>{title}</b></a><span class="sp"></span>
<button class="g-plate g-prog" aria-label="{L[l]['quests']} {at}/17"><span class="g-pips">{pips}</span>{at}/17</button>
<button class="g-plate g-icon" aria-label="Settings">{ico('settings')}</button></header>'''
def card(l,ed,qid,taken,sockets,status=''):
    v,c=verse(qid,ed,taken); q=Q[qid]; s=ST[qid]; si=game['stages'].index(s)+1; r=c['ref']
    ref=(f"{L[l]['gen']} {r['c']}:{r['v'][0]}" if l=='en' else f"{L[l]['gen']} {r['c']}:{r['v'][0]}")+('' if r['v'][0]==r['v'][1] else f"–{r['v'][1]}")
    so=''.join(f'<button class="g-socket{" full" if val else ""}" aria-pressed="{"true" if aim else "false"}"><small>{name}</small><span>{val or "—"}</span></button>' for name,val,aim in sockets)
    return f'''<section class="g-card" lang="{'zh-Hans' if l=='zh' else 'en'}"><span class="g-stage">{L[l]['stage']} {si} · {W(s['title'],l)}</span><h2>{W(q['title'],l)}</h2><p class="g-prompt">{W(q['prompt'],l)}</p>
<div class="g-ref"><span>{ref}</span><a href="#">{L[l]['read']}{ico('next')}</a></div><p class="g-verse">{v}</p>
<div class="g-sockets">{so}</div><p class="g-status" role="status">{status}</p><button class="g-roll" aria-label="Collapse card">{ico('roll')}</button></section>'''
def actions(l): return f'''<div class="g-actions"><button class="g-btn">{ico('undo')}{L[l]['undo']}</button><button class="g-btn g-btn--go">{ico('build')}{L[l]['build']}</button><button class="g-btn g-btn--wood">{ico('learn')}{L[l]['learn']}</button></div>'''
CAM=''.join(f'<button class="g-icon" aria-label="{a}">{ico(i)}</button>' for i,a in [('rotl','Turn left'),('rotr','Turn right'),('frame','Frame quest'),('minus','Zoom out'),('plus','Zoom in'),('cutaway','Cutaway')])
cam=f'<nav class="g-plate g-cam" aria-label="Camera">{CAM}</nav>'
fab=f'<button class="g-plate g-icon g-cam-fab" aria-label="Camera" aria-expanded="false">{ico("camera")}</button>'
def qrow(qid,l,state,count='',sub=True):
    q=Q[qid]; return f'''<div class="g-q {state}"><span class="g-box">{ico('check')}</span><span><b>{W(q['title'],l)}</b>{'<small>'+W(q['prompt'],l)+'</small>' if sub and state=='now' else ''}</span><em>{count}</em></div>'''
def quests(l,qid,counts):
    s=ST[qid]; ids=[q['id'] for q in s['quests']]; i=ids.index(qid)
    rows=''.join(qrow(x,l,'done' if k<i else 'now' if k==i else 'later',counts.get(x,'')) for k,x in enumerate(ids))
    return f'''<aside class="g-plate g-quests"><div class="g-q-head">{ico('quests')}{L[l]['quests']}<span>{i}/{len(ids)}</span></div>{rows}<button class="g-q-all">{L[l]['all']}{ico('next')}</button></aside>'''
def page(name,title,note,body,bare=False):
    open(OUT+name,'w').write(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>
<link rel="stylesheet" href="look.css"><link rel="stylesheet" href="icons.css"><link rel="stylesheet" href="scenes.css">
<body class="mock{' bare' if bare else ''}">{'' if bare else f'<h1>{title}</h1><p class="note">{note}</p>'}{body}</body></html>''')
def frame(cls,scene,inner,cap=''): return f'<figure><div class="dev {cls}"><div class="scene scene--{scene}" role="img" aria-label="Build scene"></div>{inner}</div>{"<figcaption>"+cap+"</figcaption>" if cap else ""}</figure>'
k=390/293
def handles(l,sx=k,a=(130,420),b=(258,464)): return f'<span class="g-handle aim" style="left:{a[0]*sx:.0f}px;top:{a[1]*sx:.0f}px">{L[l]["length"]} —</span><span class="g-handle full" style="left:{min(b[0]*sx,352 if sx==k else 9999):.0f}px;top:{b[1]*sx:.0f}px">{L[l]["width"]} 50</span>'
# phone
pe=top('en',1,0,"Noah's Ark")+card('en','bsb-yhwh','a1.2',(1,),[('Length','',True),('Width','50 cubits wide',False)],L['en']['placed'])+handles('en')+'<p class="g-toast" role="status">'+L['en']['placed']+'</p>'+fab+actions('en')
pz=top('zh',1,0,'挪亚方舟')+card('zh','cuvs-yhwh','a1.2',(1,),[('长','',True),('宽','宽五十肘',False)],L['zh']['placed'])+handles('zh')+'<p class="g-toast" role="status">'+L['zh']['placed']+'</p>'+fab+actions('zh')
fly='<span class="g-fly" style="left:120px;top:470px">300 cubits long</span>'+''.join(f'<i class="g-trail" style="left:{x}px;top:{y}px;opacity:{o}"></i>' for x,y,o in [(236,404,.3),(226,426,.5),(212,448,.7)])
pf=top('en',1,0,"Noah's Ark")+card('en','bsb-yhwh','a1.2',(0,1),[('Length','300 cubits long',False),('Width','50 cubits wide',False)],'')+fly+handles('en')+cam+fab+actions('en')
ks=2
pl=top('en',1,0,"Noah's Ark")+card('en','bsb-yhwh','a1.2',(1,),[('Length','',True),('Width','50 cubits wide',False)],'')+handles('en',ks,(252,106),(380,150))+fab+actions('en')
page('mock-phone.html','Games look — phone','Quest a1.2 after the first take (the same moment as shots-p0/play-a1.2-taken). The scene is the reference render at the phone\'s real internal size, 293 × 633 texels; view at device-pixel-ratio 3 for exact texels. Frames: portrait light · portrait dark (简体) · a take in flight with the camera cluster open · landscape.',
 '<div class="frames">'+frame('phone','phone',pe,'Portrait, light — 390 × 844')+frame('phone dark','phone-dark',pz,'Portrait, dark, 简体')+frame('phone','phone',pf,'Second take in flight; camera cluster open')+frame('land','land',pl,'Landscape — 844 × 390')+'</div>')
# desktop
def desk(dark):
    l='en'; return top(l,9,3,"Noah's Ark")+card(l,'bsb-yhwh','a4.2',(0,),[(L[l]['pick'],'two of every living creature',False)] if False else SOCK,'')+quests(l,'a4.2',{'a4.2':CNT})+cam+actions(l)
c42=[c for c in cards['a4.2']['bsb-yhwh'] if c['ref']['role']=='card'][0]; tk=sorted(c42['takes'],key=lambda k:k['start'])
SOCK=[(L['en']['pick'],tk[0]['text'],False)]+[(L['en']['pick'],'',i==1) for i in range(1,len(tk))]; CNT=f'1/{len(tk)}'
page('mock-desktop.html','Games look — desktop','',frame('desk','desktop',desk(False))+frame('desk dark','desktop-dark',desk(True)),bare=True)
# finish + moment
def fin(l,title):
    return f'''<section class="g-plate g-finish"><div class="g-eyebrow"><span class="g-pips">{'<i class="done"></i>'*6}</span>{L[l]['finished']}</div><h2>{title}</h2>
<div class="g-stats"><span class="g-stat">{ico('quests')}17/17</span><span class="g-stat">{ico('time')}18 {L[l]['min']}</span><span class="g-stat gold">{ico('rod')}{L[l]['cubit']}</span></div>
<div class="g-row"><a class="g-btn g-btn--gold" href="#">{ico('walk')}{L[l]['walk']}</a><button class="g-btn">{ico('replay')}{L[l]['replay']}</button><button class="g-btn">{ico('look')}{L[l]['look']}</button><button class="g-btn g-btn--quiet">{L[l]['again']}</button></div></section>'''
def moment(l,sid):
    i=[s['id'] for s in game['stages']].index(sid); s=game['stages'][i]; pips=''.join('<i class="%s"></i>'%('done' if j<=i else '') for j in range(6))
    rows=''.join(qrow(q['id'],l,'done',sub=False) for q in s['quests'])
    return f'''<section class="g-plate g-moment"><div class="g-eyebrow"><span class="g-pips">{pips}</span>{L[l]['stage']} {i+1}/6 · {L[l]['done']}</div><h2>{W(s['title'],l)}</h2>{rows}
<div class="g-row"><button class="g-btn">{ico('replay')}{L[l]['replay']}</button><button class="g-btn g-btn--go">{L[l]['next']}{ico('next')}</button></div></section>'''
page('mock-finish.html','Games look — finish screen and stage-end card','The finish screen docks low so the finished ark stays in view; the bow is Gen 9:13, drawn as flat palette bands. Below: the stage-end moment card, shown once the stage\'s moment has played.',
 '<div class="frames">'+frame('desk','finish-desktop',top('en',17,6,"Noah's Ark")+fin('en',"Noah's Ark")+cam.replace('g-cam"','g-cam" style="bottom:auto;top:76px"'),'Finish, desktop — 1440 × 900')+frame('phone','finish-phone',top('zh',17,6,'挪亚方舟')+fin('zh','挪亚方舟'),'Finish, phone, 简体')+frame('phone dark','phone-dark',top('en',3,0,"Noah's Ark")+moment('en','a1'),'Stage-end card, phone, dark')+frame('desk','desktop',top('en',11,3,"Noah's Ark")+moment('en','a4')+cam,'Stage-end card, desktop')+'</div>')
print(len(tk),[t['text'] for t in tk]); print(c42['text'][:200])
