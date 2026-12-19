const pane=document.getElementById('guide')
const main=document.querySelector('main')
main.inert=true
const send=data=>pane.contentWindow.postMessage(data,location.origin)
let loading=false,installOffer
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installOffer=e
 send({type:'installable'})
})
window.addEventListener('appinstalled',()=>send({type:'installed'}))
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==pane.contentWindow)return
 if(e.data?.type==='ready'){
  if(installOffer)send({type:'installable'})
  const url=new URL(location.href)
  if(url.searchParams.has('scene'))send({type:'select',id:Number(url.searchParams.get('scene')),mode:url.searchParams.get('mode')})
 }
 if(e.data?.type==='install'&&installOffer){
  await installOffer.prompt()
  installOffer=null
  send({type:'installed'})
 }
 if(e.data?.type!=='map'||loading||window.showMap)return
 if(!document.createElement('canvas').getContext('webgl2')){
  send({type:'failed'});return
 }
 loading=true
 const script=document.createElement('script')
 script.src='bundle.js'
 script.onload=()=>{loading=false;window.showMap?window.showMap(e.data.id):send({type:'failed'})}
 script.onerror=()=>{loading=false;send({type:'failed'})}
 document.head.append(script)
})
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('sw.js').then(async()=>{
  await navigator.serviceWorker.ready
  send({type:'cached'})
 }).catch(()=>send({type:'uncached'}))
}
