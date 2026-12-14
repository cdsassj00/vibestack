from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import sys,json,base64,hashlib
from os import environ
root='http://localhost:'+environ.get('MOTION_PORT','49327')
url=root+'/motion/studio/'
out=Path(environ.get('SHOTS','../outputs/motion-studio/review'))
out.mkdir(exist_ok=True,parents=True)
n=sys.argv[1] if len(sys.argv)>1 else '1'
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 err=[];requests=[]
 p.on('pageerror',lambda x:(print(x,x.stack[:340]),err.append(str(x))))
 p.on('console',lambda x:print(x.text[:120]) if x.type=='error' else None)
 p.set_default_timeout(4600)
 response={'name':'도시의 밤','shots':[{'scene':'city','time':8,'cam':'fly','look':'blue'},{'scene':'title','time':4,'title':'연결','trans':'fade'}]}
 def route(r):
  req=r.request
  if req.url==root+'/motion-plan':
   assert req.headers['authorization']=='Bearer dummy-test-credential'
   requests.append(req.post_data_json)
   r.fulfill(json={'text':json.dumps(response)})
  elif req.url.startswith(root+'/'):r.continue_()
  elif req.url.startswith('https://openrouter.ai/auth?'):
   q=parse_qs(urlsplit(req.url).query)
   assert q['code_challenge_method']==['S256']
   requests.append(q)
   r.fulfill(status=302,headers={'Location':q['callback_url'][0]+'&code=test-code'})
  elif req.url=='https://openrouter.ai/api/v1/auth/keys':
   d=req.post_data_json
   assert d['code']=='test-code'
   assert base64.urlsafe_b64encode(hashlib.sha256(d['code_verifier'].encode()).digest()).decode().rstrip('=')==requests[-1]['code_challenge'][0]
   r.fulfill(json={'key':'dummy-test-credential'},headers={'Access-Control-Allow-Origin':root})
  else:r.abort()
 p.route('**/*',route)
 e=p.evaluate
 click=lambda k:p.locator('#'+k).click()
 def shot(id):
  p.wait_for_timeout(180);p.screenshot(path=str(out/(id+n+'.png')))
  print(id,e("['body','header','#content','#desk','#transport'].filter(k=>{let a=document.querySelector(k);return a&&a.scrollWidth>a.clientWidth+1})"))
 p.goto(root+'/motion/');shot('vs-entry')
 p.locator('a[href="/motion/studio/"]').first.click();p.wait_for_url(url)
 p.evaluate('document.fonts.ready');shot('vs-studio')
 click('director');p.fill('#topic','도시 야경을 보여주고 끝에 연결이라고 써 줘.');shot('vs-ai')
 for provider in ['anthropic','openai','openrouter']:
  p.select_option('#provider',provider);p.fill('#key','dummy-test-credential');click('go');p.wait_for_selector('#apply:visible')
  assert requests[-1]['provider']==provider
 click('apply'); assert e('ui.state.name')=='도시의 밤'
 click('undo');assert e('ui.state.name')!='도시의 밤'
 click('director');p.select_option('#provider','manual');p.fill('#answer','{"shots":[{"scene":"bad"}]}');click('parse');assert not p.is_visible('#apply')
 p.set_viewport_size(dict(width=390,height=844));shot('vs-chat')
 p.fill('#answer',json.dumps(response));click('parse');click('apply')
 assert e('ui.state.shots.length')==2
 click('director');p.select_option('#provider','openrouter');shot('vs-mobile')
 click('link')
 p.wait_for_selector('#unlink:visible')
 assert 'code=' not in p.url
 assert e('ui.state.name')=='도시의 밤'
 assert e('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)').find('dummy-test-credential')<0
 click('go');p.wait_for_selector('#apply:visible');click('unlink')
 p.select_option('#scope','one');p.select_option('#provider','manual')
 p.fill('#answer','{"shots":[{"scene":"globe","cam":"in"}]}');click('parse');click('apply')
 assert e('ui.state.shots.map(a=>a.scene)')==['globe','title']
 assert e('ui.state.shots[0].time')==8
 click('director');p.select_option('#scope','edit');p.fill('#answer',json.dumps(response));click('parse')
 shot('vs-review')
 for w in [320,390,768,960,1100,1280,1440]:
  p.set_viewport_size(dict(width=w,height=850))
  print(w,e("['header','#content','footer','#view'].filter(k=>{let a=document.querySelector(k);return a.scrollWidth>a.clientWidth+1})"))
 click('close');p.reload();assert not e('ui.playing')
 assert not err
 b.close()
