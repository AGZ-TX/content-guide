const pane=document.getElementById('guide')
const main=document.querySelector('main')
const splash=document.getElementById('launch')
let loading=false,installOffer,guideReady=false,pending,failed=false
const send=data=>pane.contentWindow.postMessage(data,location.origin)
const url=new URL(location.href)
const direct=url.hash!=='#map'&&(url.searchParams.has('scene')||url.hash==='#shots')
function showGuide(selection){
 main.inert=true
 splash.hidden=true
 pane.hidden=false
 if(selection){
  if(guideReady)send(selection)
  else pending=selection
 }
 pane.focus()
}
function unavailable(){
 loading=false
 failed=true
 showGuide()
 if(guideReady)send({type:'failed'})
}
function openMap(id){
 if(!navigator.onLine)return showGuide()
 failed=false
 const display=()=>{
  splash.hidden=true
  pane.hidden=true
  main.inert=false
  window.showMap(id)
 }
 if(window.showMap)return display()
 if(loading)return
 const gl=document.createElement('canvas').getContext('webgl2')
 if(!gl)return unavailable()
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 loading=true
 splash.hidden=false
 pane.hidden=true
 const script=document.createElement('script')
 script.src='bundle.js?v=14'
 script.onload=()=>{
  loading=false
  if(!window.showMap)return unavailable()
  if(history.state?.view==='map'&&navigator.onLine)display()
  else showGuide()
 }
 script.onerror=unavailable
 document.head.append(script)
}
function route(view,id,selection){
 if(view!==history.state?.view)
  history.pushState({view,id},'',view==='map'?'#map':'#shots')
 if(view==='map')openMap(id)
 else showGuide(selection)
}
window.openShots=selection=>route('shots',null,selection)
window.addEventListener('popstate',e=>{
 if(e.state?.view==='map')openMap(e.state.id)
 else showGuide()
})
window.addEventListener('offline',()=>{
 if(!pane.hidden)return
 for(const dialog of main.querySelectorAll('dialog[open]'))dialog.close()
 if(window.openCurrentShots)window.openCurrentShots()
 else showGuide()
})
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installOffer=e
 send({type:'installable'})
})
window.addEventListener('appinstalled',()=>send({type:'installed'}))
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==pane.contentWindow)return
 if(e.data?.type==='ready'){
  guideReady=true
  if(installOffer)send({type:'installable'})
  if(pending){send(pending);pending=null}
  if(failed)send({type:'failed'})
 }
 if(e.data?.type==='install'&&installOffer){
  await installOffer.prompt()
  installOffer=null
  send({type:'installed'})
 }
 if(e.data?.type==='map')route('map',e.data.id)
})
const startInGuide=direct||!navigator.onLine
history.replaceState({view:startInGuide?'shots':'map'},'')
if(startInGuide)showGuide(url.searchParams.has('scene')?{type:'select',id:Number(url.searchParams.get('scene')),mode:url.searchParams.get('mode')}:null)
else openMap(null)
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('sw.js').then(async()=>{
  await navigator.serviceWorker.ready
  send({type:'cached'})
 }).catch(()=>send({type:'uncached'}))
}
