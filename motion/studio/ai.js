(() => {
'use strict';
const el = id => document.getElementById(id);
const models = {openrouter:'openai/gpt-5-mini',openai:'gpt-5-mini',anthropic:'claude-sonnet-5-5'};
const local = ['localhost','127.0.0.1'].includes(location.hostname);
const api = local ? '/motion-plan' : 'https://vibestack.sjshin.workers.dev/motion-plan';
const callback = location.origin + '/motion/studio/';
const flow = 'vs.motion.pkce.v1';
let connected = '', provider='openrouter', requestText='', scope='new', abort, pending, sourceIndex=0;
const {subjects,looks,cameras,moves,effects,joins,blank,label}=Studio;
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
function hint(msg) { if(el('hint'))el('hint').textContent=msg }
function fail(msg) {throw new Error(msg)}
function item(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node}
function forget(){
 connected='';
 if(el('key'))el('key').value='';
}
function clearPlan(){
 pending=null;el('result').replaceChildren();el('apply').hidden=true;hint('');
}
function prompt() {
 const topic=el('topic').value.trim();
 if(!topic)fail('주제나 대본을 입력하세요.');
 const project=ui.state, i=sourceIndex;
 const [l,r]=group(project,i);
 const goal=scope==='new'?'새 프로젝트를 만든다.':scope==='one'
 ?'다음 장면 하나만 수정한다. 유지할 설정도 출력한다. 길이와 전환은 유지한다. 대상 '+JSON.stringify(project.shots[i])+(l!==r?' 연결된 원테이크 구간도 같은 설정을 쓴다.':'')
 :'현재 프로젝트를 수정한다. 변경하지 않은 장면도 포함한다. '+JSON.stringify(project);
 const catalog=Object.entries(terms).map(([k,t])=>k+'='+t.ko).join(', ');
 const msg=[
 '한국어 모션그래픽 연출가로서 영상 편집기에 넣을 JSON 객체 하나만 반환한다. 설명, 코드, URL을 출력하지 않는다.',
 goal,'요청 내용 '+JSON.stringify(topic),
 '형식 {"name":"프로젝트명","ratio":"16:9","shots":[{"scene":"city","time":6,"cam":"fly","look":"base","ease":"linear","fx":"hud","trans":"cut","accent":"#ff6935"}]}',
 'name 1~36자, ratio는 16:9, 9:16, 1:1, 4:5, 2.39:1 중 하나. 기본 비율 '+project.ratio+'. shots는 '+(scope==='one'?'정확히 1개':'1~16개')+'. time은 정수 2~30초. 요청한 총길이를 지킨다. 내용에 맞는 기승전결을 구성한다.',
 '각 장면에 scene 필수. title 소재는 title 필드에 18자 이내 화면 문구를 쓴다. 예시 데이터는 실제 통계처럼 연출하지 않는다. 지원하지 않는 소재는 제목이나 아래 시연 중 가장 가까운 것을 고른다.',
 '장면 소재와 설정 키는 다음 표의 영문을 그대로 사용한다.',
 JSON.stringify({scene:subjects,cam:cameras,look:looks,ease:moves,trans:joins,fx:effects}),
 'fx2도 fx와 같은 목록. trans는 이전 장면에서 들어오는 전환. one은 동일한 장면을 연장할 때만 쓴다. 첫 장면은 cut. 선택 필드 span은 0.25,0.5,1,1.5,2 중 하나. fov 36~98, light 35~170, glow 및 fog 0~100, pen 0.4~3, amount 10~100, height -8~12, reverse는 불리언. 강조색은 #RRGGBB.',
 'scene에는 다음 시연 ID도 가능하다. 해당 시연은 원래의 동작과 구도를 유지하도록 기본 cam을 lock으로 둔다.',catalog
 ].join('\n');
 if(msg.length>32000)fail('요청이 너무 깁니다. 대본을 줄여 주세요.');
 return msg;
}
function group(p,i){let l=i,r=i;while(l>0&&p.shots[l].trans==='one')l--;while(p.shots[r+1]?.trans==='one')r++;return [l,r]}
function parse(s){
 if(!s||s.length>60000)fail('연출안 길이를 확인하세요.');
 let raw;
 try{raw=JSON.parse(s.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))}
 catch{fail('JSON을 읽을 수 없습니다. 설명을 제외하고 연출안 전체를 붙여 넣으세요.')}
 if(!Array.isArray(raw?.shots)||!raw.shots.length||raw.shots.length>16||scope==='one'&&raw.shots.length!==1)fail('장면 수가 선택한 작업과 맞지 않습니다.');
 const current=structuredClone(ui.state);
 const scenes=raw.shots.map((a,i)=>{
  if(!a||typeof a.scene!=='string'||(!Object.hasOwn(subjects,a.scene)&&!Object.hasOwn(terms,a.scene)))fail((i+1)+'번째 장면의 소재를 지원하지 않습니다.');
  const base=scope==='one'?current.shots[sourceIndex]:{...blank,cam:terms[a.scene]||a.scene==='title'?'lock':'fly'};
  const shot=Object.fromEntries(Object.keys(blank).map(k=>[k,Object.hasOwn(a,k)?a[k]:base[k]]));
  if(!i&&scope!=='one')shot.trans='cut';
  return shot;
 });
 let out;
 if(scope==='one'){
  const [l,r]=group(current,sourceIndex);
  for(let i=l;i<=r;i++){
   const {time,trans,span}=current.shots[i];
   current.shots[i]={...scenes[0],time,trans,span}
  }
  out=current;
 }else{
  out={name:raw.name??current.name,ratio:raw.ratio??current.ratio,shots:scenes};
 }
 try{return ui.validate(out)}catch{fail('설정 범위나 원테이크 연결이 올바르지 않습니다. 장면 길이, 효과 이름, 색상과 설정을 확인하세요.')}
}
function review(text){
 clearPlan();
 const p=parse(text),box=el('result');
 pending=p;
 box.append(item('strong',p.name+' · '+p.shots.length+'장면 · '+Studio.duration(p)+'초 · '+p.ratio));
 const list=item('ol','');
 p.shots.forEach((a,i)=>{
  const title=a.scene==='title'?'“'+a.title+'”':label(a.scene);
  list.append(item('li',[title,a.time+'초',looks[a.look],cameras[a.cam],i?joins[a.trans]:'시작'].join(' · ')))
 });
 box.append(list);
 el('apply').hidden=false;
 el('apply').scrollIntoView({block:'nearest'});
}
async function login(){
 if(!window.isSecureContext||(!local&&location.protocol!=='https:')||location.protocol==='file:')fail('로그인은 HTTPS 또는 localhost에서 가능합니다.');
 const verifier=random(),state=random();
 const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const back=new URL(callback);
 back.searchParams.set('state',state);
 const target=new URL('https://openrouter.ai/auth');
 target.searchParams.set('callback_url',back.href);
 target.searchParams.set('code_challenge',challenge);
 target.searchParams.set('code_challenge_method','S256');
 try{
  sessionStorage.setItem(flow,JSON.stringify({verifier,state,expires:Date.now()+600000,project:ui.state,index:sourceIndex,topic:el('topic').value,scope,model:el('model').value}))
 }catch{fail('로그인하려면 이 탭의 임시 저장을 허용해 주세요.')}
 location.assign(target.href);
}
function fields(){
 clearPlan();
 const manual=provider==='manual',oauth=provider==='openrouter';
 el('apiBox').hidden=manual;el('chat').hidden=!manual;
 el('go').hidden=manual;el('link').hidden=!oauth||!!connected;
 el('unlink').hidden=!oauth||!connected;el('keyBox').hidden=oauth&&!!connected;
 el('key').value='';el('model').value=models[provider]||'';
 el('linkInfo').textContent=oauth&&connected?'OpenRouter가 이 탭에 연결됐습니다. 사용료는 본인 크레딧에서 차감됩니다.':'개인 API 키와 요청을 VibeStack 중계 서버를 통해 선택한 제공사에 전송합니다. API 사용료가 발생할 수 있습니다. 키는 저장하지 않습니다.';
 el('answer').value='';el('answerBox').hidden=!manual;
}
function open(){
 sourceIndex=ui.index;
 el('modal').classList.add('ai');
 ui.modal('AI 연출',`
 <label>주제 또는 수정 요청<textarea id="topic" maxlength="6000" placeholder="밤의 도시에서 지구의 통신망으로 이어지는 20초 영상. 주황색 선을 따라가다가 마지막에 ‘연결’을 보여 줘."></textarea></label>
 <div class="row"><label>작업 범위<select id="scope"><option value="new">새 영상 구성</option><option value="one">현재 장면 수정</option><option value="edit">전체 흐름 수정</option></select></label>
 <label>연결 방식<select id="provider"><option value="openrouter">OpenRouter</option><option value="openai">OpenAI API</option><option value="anthropic">Claude API</option><option value="manual">구독 채팅</option></select></label></div>
 <small id="scopeInfo"></small>
 <div id="apiBox" class="providerBox">
 <div class="row"><button id="link" class="border">OpenRouter 로그인 ↗</button><button id="unlink" class="border">이 탭에서 연결 해제</button></div>
 <div class="row"><label id="keyBox">개인 API 키<input id="key" autocomplete="off" type="password" maxlength="512" spellcheck="false" placeholder="키 입력"></label>
 <label>모델 ID<input id="model" type="text" maxlength="120" autocomplete="off" spellcheck="false"></label></div>
 <small id="linkInfo"></small></div>
 <div id="chat" hidden class="providerBox"><small>아래에서 지시문을 복사한 뒤 공식 사이트에 로그인해 붙여 넣으세요. 답변의 JSON을 가져오면 기존 구독 범위에서 연출안을 적용할 수 있습니다. 로그인 정보와 대화는 자동으로 가져오지 않습니다.</small>
 <div class="row"><button class="border" id="copyPrompt">지시문 복사</button><a class="btnLink" target="_blank" rel="noopener noreferrer" href="https://chatgpt.com/">ChatGPT 열기 ↗</a><a class="btnLink" target="_blank" rel="noopener noreferrer" href="https://claude.ai/new">Claude 열기 ↗</a></div></div>
 <div id="answerBox" hidden><label>연출안 JSON<textarea id="answer" spellcheck="false" maxlength="60000" placeholder='{"name":"연결","shots":[{"scene":"city","time":8}]}'></textarea></label>
 <button id="parse" class="border">연출안 확인</button></div>
 <div id="hint" role="status"></div>
 <div id="result"></div><div class="row"><button id="go" class="primary">연출안 생성</button><button id="apply" class="primary" hidden>타임라인에 적용</button></div>`);
 const current=ui.state.shots[sourceIndex];
 el('topic').value=requestText;el('scope').value=scope;el('provider').value=provider;
 function scopeNote(){
  scope=el('scope').value;
  const [l,r]=group(ui.state,sourceIndex);
  el('scopeInfo').textContent=scope==='one'?((l===r?'장면 '+(l+1):'원테이크 '+(l+1)+'~'+(r+1)+' 구간')+' · '+label(current.scene)+' 설정을 포함합니다. 길이는 유지합니다.'):scope==='edit'?'현재 프로젝트의 전체 설정과 문구를 포함합니다.':'지금 입력한 주제와 화면 비율로 구성합니다. 적용 전에는 기존 작업이 유지됩니다.';
  clearPlan();
 }
 el('provider').onchange=()=>{provider=el('provider').value;fields()};
 el('scope').onchange=scopeNote;
 for(const id of ['topic','model','key','answer'])el(id).oninput=clearPlan;
 el('link').onclick=()=>login().catch(e=>hint(e.message));
 el('unlink').onclick=()=>{forget();fields();hint('이 탭에서 키를 지웠습니다. 발급된 키는 OpenRouter에서도 폐기할 수 있습니다.')};
 el('copyPrompt').onclick=async()=>{
  let text;try{text=prompt()}catch(e){hint(e.message);return}
  try{await navigator.clipboard.writeText(text);hint('지시문을 복사했습니다.')}
  catch{el('answer').value=text;el('answer').select();hint('선택된 지시문을 복사한 후 답변으로 교체하세요.')}
 };
 el('parse').onclick=()=>{try{review(el('answer').value)}catch(e){hint(e.message)}};
 el('go').onclick=generate;
 el('apply').onclick=()=>{
  if(!pending)return;
  let p=pending,i=scope==='one'?sourceIndex:0;
  ui.close();ui.load(p);ui.jump(Studio.start(p,i));if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ui.run();
  ui.message('연출안을 적용했습니다. 실행 취소로 되돌릴 수 있습니다.')
 };
 scopeNote();fields();el('topic').focus()
}
async function generate(){
 clearPlan();
 let task;try{task=prompt()}catch(e){hint(e.message);return}
 const key=provider==='openrouter'&&connected?connected:el('key').value.trim();
 const model=el('model').value.trim();
 if(!/^[\x21-\x7e]{12,512}$/.test(key))return hint('연결 방식을 확인하고 API 키를 입력하세요.');
 if(!/^[\w.:/-]{1,120}$/.test(model))return hint('사용할 모델 ID를 입력하세요.');
 const ctrl=new AbortController();abort=ctrl;
 const controls=[...el('content').querySelectorAll('button, input, textarea, select')];
 controls.forEach(x=>x.disabled=true);
 hint('연출안을 만들고 있습니다. 창을 닫으면 요청을 중단합니다.');
 const timer=setTimeout(()=>ctrl.abort(),93000);
 try{
  const r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},credentials:'omit',redirect:'error',cache:'no-store',signal:ctrl.signal,body:JSON.stringify({provider,model,prompt:task})});
  if(abort!==ctrl)return;
  if(!r.ok){
   const errors={400:'모델 ID와 요청 형식을 확인하세요.',401:'인증에 실패했습니다. 키를 확인하세요.',402:'크레딧을 확인하세요.',403:'호출 권한을 확인하세요.',404:'모델 또는 중계 주소를 확인하세요.',429:'요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.'};
   return hint(errors[r.status]||'응답을 받지 못했습니다. 모델과 연결 상태를 확인하세요.')
  }
  const {text}=await r.json();
  if(abort!==ctrl)return;
  try{review(text)}catch(e){el('answerBox').hidden=false;el('answer').value=text;hint(e.message)}
 }catch{if(abort===ctrl)hint('연결이 중단되었거나 시간이 초과되었습니다.')}
 finally{clearTimeout(timer);controls.forEach(x=>x.disabled=false);if(abort===ctrl)abort=null}
}
el('director').onclick=open;
el('modal').addEventListener('close',()=>{
 if(!el('modal').classList.contains('ai'))return;
 requestText=el('topic').value;el('key').value='';
 abort?.abort();abort=null;pending=null;el('modal').classList.remove('ai');
 el('content').replaceChildren();
});
async function finish(){
 const q=new URLSearchParams(location.search);
 if(!q.has('state')&&!q.has('code')&&!q.has('error'))return;
 history.replaceState(null,'',location.pathname);
 let d;
 try{
  d=JSON.parse(sessionStorage.getItem(flow));
  if(!d||d.state!==q.get('state')||d.expires<Date.now())fail('로그인 요청이 만료됐습니다.');
  sessionStorage.removeItem(flow);
  const p=ui.validate(d.project);
  ui.load(p);ui.jump(Studio.start(p,d.index)+.15);scope=d.scope;requestText=d.topic;open();el('model').value=d.model;
  if(!q.get('code'))return hint('로그인을 취소했습니다.');
  hint('OpenRouter에서 연결을 확인하고 있습니다.');
  const r=await fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body:JSON.stringify({code:q.get('code'),code_verifier:d.verifier,code_challenge_method:'S256'})});
  if(!r.ok)throw Error();
  const result=await r.json();
  if(typeof result.key!=='string'||!result.key)throw Error();
  connected=result.key;
  if(el('provider')?.value==='openrouter'){fields();el('model').value=d.model;hint('연결됐습니다. 연출안 생성을 눌러 시작하세요.')}
 }catch{if(!el('topic'))open();hint('로그인을 완료하지 못했습니다. 같은 탭에서 다시 연결하세요.')}
}
finish();
})();
