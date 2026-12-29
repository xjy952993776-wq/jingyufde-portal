'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const menu=$('#menu'), burger=$('#burger')
function toggleMenu(on=false){
  menu.classList.toggle('open',on)
  burger.setAttribute('aria-expanded',String(on))
}
burger.onclick=()=>toggleMenu(!menu.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#burger'))toggleMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu()})

const movie=$('video'), film=$('#film')
function openVideo(){
  let size=matchMedia('(max-width:620px)').matches?'mobile':'wide'
  if(movie.dataset.size!==size){
    movie.dataset.size=size
    movie.poster='assets/meeting-'+size+'.jpg'
    movie.src='assets/meeting-'+size+'.mp4'
    $('#movieLink').href=movie.src
  }
  movie.play().catch(()=>{}) // Native controls remain available if inline play is blocked.
}
movie.ontimeupdate=()=>{
  const chapters=all('[data-time]')
  const active=chapters.filter(b=>+b.dataset.time<=movie.currentTime).pop()
  chapters.forEach(b=>b.classList.toggle('active',b===active))
}
all('[data-time]').forEach(b=>b.onclick=()=>{
  movie.currentTime=+b.dataset.time
  movie.play().catch(()=>{})
})
all('[data-dialog]').forEach(b=>b.onclick=()=>{
  const dialog=$('#'+b.dataset.dialog)
  dialog.showModal()
  if(dialog===film)openVideo()
})
all('dialog').forEach(dialog=>{
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    const box=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close()
  }
  dialog.onclose=()=>{
    if(dialog===film)movie.pause()
    if(dialog.id==='lead'){form.reset();form.querySelector('[role=status]').textContent=''}
  }
})
const form=$('#bottom-lead-form')
form.onsubmit=async e=>{
  e.preventDefault()
  const label=form.querySelector('[role=status]'),btn=form.querySelector('.primary')
  if(btn.disabled)return
  const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]))
  if(!values.name.trim()||!/^1[3-9]\d{9}$|^[a-zA-Z0-9_\-\u4e00-\u9fa5]{3,40}$/.test(values.contact.trim())){
    label.textContent='请核对称呼和联系方式。';return
  }
  btn.disabled=true
  label.textContent='正在提交…'
  try{
    const res=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values,revenue_tier:'暂未填写（选填）',source:'bottom_form',pain_points:[]})})
    if(!res.ok||!(await res.json()).ok)throw Error()
    form.reset(); label.textContent='已提交，我会按您留下的方式联系。'
  }catch{label.textContent='未收到预约确认，请点上方「微信联系」扫码联系鲸鱼兄。'}
  finally{btn.disabled=false}
}

// Each role opens the same case at the moment it reaches them. Outcomes persist across views.
const stages={
 draft:['ops','08:55　/　运营提交','今天能多投 $20 吗？','这款灯近 7 天 ACOS 为 18.4%。想把日预算从 $70 调到 $90，先按公司标准检查一次。','日预算　$70 → $90<br>补货可售日　<strong>未填写</strong>',['check','提交申请，检查遗漏']],
 check:['ops','09:00　/　规则校验','漏了补货可售日','只填了到仓时间。规则拦住加投，提醒运营核对上架时间，无需重填其他信息。','<strong>待认领</strong>　11:00 前补充可售日或说明进度。',['claim','认领并补充进度']],
 claim:['ops','09:00　/　运营已认领','已补上进度，等仓库确认','运营在原申请上补充了货件进度。主管能看到跟进记录，老板暂时不用批。','货件在途，预计 12 天后到仓。已询问上架时间，11:00 再核对。',['lead','到 11:00，看主管怎么处理']],
 lead:['lead','11:00　/　主管协调','货在路上，哪天能卖？','运营 9 点已认领，仓库仍未确认可售日。请主管协调调拨或加急，再决定这笔加投怎么走。','<strong>主管权限</strong>　补货可衔接、日增不超过 $20 且没有其他风险，才可由主管复核。',['boss','可售日未确认，仍要加投 → 老板'],['safe','试另一种情况，调拨能接上']],
 within:['boss','11:20　/　老板视角','没有需要你审批的事项','主管已经协调好调拨，日增 $20 在权限内。无需老板重复审批。','主管复核后，仍需由运营跟进实际可售进度。',['safe','返回主管复核']],
 safe:['lead','11:20　/　主管复核','调拨能接上，主管权限内复核','另有调拨库存已确认第 6 天可售，数量足够衔接。原货件仍预计第 12 天到仓。','日增 $20，未超权限，无其他高风险。先核实投放计划，老板无需重复审批。',['review','主管完成复核'],['lead','返回主管协调']],
 boss:['boss','11:20　/　老板审批','缺货风险未解，还要加投？','主管已协调，仍未确认可售日。运营仍想每天追加 $20，触发高风险审批。历史 ACOS 不能单独证明加投能赚钱。','<strong>建议暂缓追加</strong>　保留 $70 日预算，16:00 再核对补货进展。',['hold','暂缓追加'],['back','退回运营补充依据']]
}
const outcome={
  hold:['已暂缓，继续盯补货','暂缓追加，日预算维持 $70。','主管协调仓库，运营 16:00 更新可售日。','可售日仍未确认，主管继续跟进，若触及紧急红线立即上报。'],
  back:['已退回，等运营补依据','退回补充，日预算维持 $70。运营需补充增量收益依据和可售日，再重新提交。','补货跟进不因退回取消，16:00 更新。','仓库尚未确认可售日。退回单仍待补充，不自动重新提交。'],
  review:['主管已复核，无需老板再批','复核已记录，后续按团队流程执行。','运营 16:00 复查调拨进展和实际销量。','调拨按计划进行，未上架前继续观察。若出现新风险，重新核验。']
}
const names={ops:'运营',lead:'主管',boss:'老板'}
let stage='draft',role='ops',decision='',updated=false,canSupply=false,opsStage='draft'
function renderStep(focus=false){
  const el=$('#step')
  let [,label,title,copy,note,...choices]=stages[stage]
  if(!decision&&canSupply&&role==='ops'){
    label='11:20　/　运营跟进'
    title='已补充调拨信息'
    copy='仓库确认调拨货件第 6 天可售，预计可衔接。'
    note='由主管复核，无需重复提交给老板。'
    choices=[['safe','回到主管复核']]
  }
  if(decision){
    const result=outcome[decision]
    label=(updated?'16:00　/　':'11:30　/　')+names[role]+'跟进'
    title=updated?'补货进度已更新':result[0]
    copy='<strong>广告审批</strong>　'+result[1]
    note='<strong>缺货风险</strong>　'+result[updated?3:2]
    choices=updated?[['reset','重新体验早会']]:[['update','查看 16:00 运营更新']]
    if(decision!=='review')choices.push(['boss','重试老板审批'])
    else choices.push(['lead','重试主管协调'])
  }
  el.innerHTML='<label>'+label+'</label><h3 tabindex="-1">'+title+'</h3><p>'+copy+'</p><div class="notice">'+note+'</div><div class="buttons">'+choices.map(([id,txt],i)=>'<button data-act="'+id+'" class="'+(i?'secondary':'primary')+'">'+txt+'</button>').join('')+'</div>'
  all('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===role)))
  if(focus){
    el.querySelector('h3').focus({preventScroll:true})
    const b=el.getBoundingClientRect()
    if(b.bottom>innerHeight-10||b.top<72)el.scrollIntoView({block:'center'})
  }
}
$('.meeting').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.role){
    role=b.dataset.role
    if(!decision&&stages[stage][0]!==role){
      if(role==='ops') stage=opsStage
      else{
        opsStage='claim'
        stage=canSupply?(role==='boss'?'within':'safe'):role
      }
    }
  }else{
    const act=b.dataset.act
    if(act==='update'){updated=true;role='ops'}
    else if(outcome[act]){decision=act}
    else{
      decision='';updated=false;stage=act==='reset'?'draft':act;role=stages[stage][0]
      canSupply=stage==='safe'
      opsStage=role==='ops'?stage:'claim'
    }
  }
  renderStep(b.dataset.act!=='reset')
  if(b.dataset.act==='reset')$('.meeting').scrollIntoView({block:'start'})
}
renderStep()
if(location.hash==='#sandbox')location.replace('#more')
if(location.hash==='#video-showcase')$('.watch').click()

// Inline transport keeps the burned-in captions visible when paused.
const seek=$('#seek'),play=$('#play'),sound=$('#sound'),expand=$('#expand')
function timecode(seconds){
  return [Math.floor(seconds/60), Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
function syncBar(){
  const playing=!movie.paused&&!movie.ended
  play.classList.toggle('playing',playing)
  play.title=playing?'暂停':'播放'
  play.setAttribute('aria-label',play.title)
  sound.classList.toggle('muted',movie.muted)
  sound.title=movie.muted?'取消静音':'静音'
  sound.setAttribute('aria-label',sound.title)
  seek.value=movie.currentTime
  $('#position').textContent=timecode(movie.currentTime)
  seek.setAttribute('aria-valuetext',timecode(movie.currentTime)+' / 01:06')
}
for(const event of ['timeupdate','play','pause','volumechange','ended','loadedmetadata','seeked'])movie.addEventListener(event,syncBar)
function togglePlayback(){
  if(movie.controls)return
  if(movie.paused)movie.play().catch(()=>fullMode(true))
  else movie.pause()
}
play.onclick=togglePlayback
movie.onclick=togglePlayback
sound.onclick=()=>{movie.muted=!movie.muted}
seek.oninput=()=>{if(movie.readyState>=1)movie.currentTime=Number(seek.value)}
function fullMode(active){
  movie.controls=active
  $('#transport').hidden=active
}
expand.onclick=async()=>{
  try{
    if(movie.requestFullscreen)await movie.requestFullscreen()
    else if(movie.webkitEnterFullscreen)movie.webkitEnterFullscreen()
    else if(movie.webkitRequestFullscreen)movie.webkitRequestFullscreen()
    else fullMode(true)
  }catch{fullMode(true)}
}
document.addEventListener('fullscreenchange',()=>fullMode(document.fullscreenElement===movie))
document.addEventListener('webkitfullscreenchange',()=>fullMode(document.webkitFullscreenElement===movie))
movie.addEventListener('webkitbeginfullscreen',()=>fullMode(true))
movie.addEventListener('webkitendfullscreen',()=>fullMode(false))
movie.addEventListener('error',()=>fullMode(true))
fullMode(false)
