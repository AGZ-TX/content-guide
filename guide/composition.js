import {scenes,studies} from './places.js'

// Ordered as voice, action, detail, wide. Each diagram follows the actual frame.
const names=[
 'Look room|Framing|Detail|Layers',
 'Rule of thirds|Lead room|Low angle|Layers',
 'Eye line|High angle|Leading lines|Framing',
 'Look room|Lead room|Detail|Leading lines',
 'Rule of thirds|Framing|Detail|Framing',
 'Low angle|Full body|Detail|Framing',
 'Low angle|High angle|Negative space|Framing',
 'Balance|Layers|Detail|Balance',
 'Layers|Balance|Detail|Framing',
 'Rule of thirds|Leading lines|Contrast|Leading lines',
 'Rule of thirds|Reflection|High angle|Leading lines',
 'Layers|Framing|Detail|Scale',
 'Contrast|Lead room|Low angle|Leading lines',
 'Rule of thirds|Low angle|Detail|Leading lines',
 'Contrast|Lead room|Detail|Scale',
 'Rule of thirds|Leading lines|Detail|Symmetry',
 'Balance|Symmetry|Leading lines|Layers',
 'Balance|Lead room|Detail|Framing',
 'Look room|Leading lines|Layers|Leading lines',
 'Rule of thirds|Layers|Detail|Low angle',
 'Negative space|Full body|Contrast|Leading lines',
 'Eye line|Full body|Detail|Framing',
 'Look room|Full body|Reflection|Layers',
 'Framing|Full body|Detail|Leading lines',
 'Look room|Lead room|Detail|Layers',
 'Layers|Leading lines|Detail|Leading lines',
 'Look room|Rule of thirds|Detail|Layers',
 'Rule of thirds|Leading lines|Reflection|Scale',
 'Contrast|Lead room|Framing|Scale',
 'Rule of thirds|Layers|Detail|Layers',
 'Look room|High angle|Detail|Framing',
 'Rule of thirds|Contrast|Detail|Leading lines',
 'Framing|Rule of thirds|Detail|Framing',
 'Rule of thirds|Balance|Reflection|Leading lines',
 'Framing|Scale|Detail|Layers',
 'Negative space|Leading lines|Rule of thirds|Framing',
 'Framing|Leading lines|Contrast|Layers',
 'Layers|Rule of thirds|Detail|Framing',
].map(s=>s.split('|'))
const paths={
 '0-0':'M400 146H665m-22 -14 22 14 -22 14',
 '1-1':'M416 273H149m22 -14 -22 14 22 14',
 '2-2':'M272 41L360 315',
 '3-3':'M86 450L385 265L269 0 M693 450L399 265L511 0',
 '9-3':'M0 53L422 249L0 410M800 15L422 249L799 416',
 '15-3':'M10 225H790',
 '16-0':'M360 145H104m22 -14 -22 14 22 14',
 '16-1':'M156 333V152Q164 72 243 0 M615 333V152Q607 72 529 0 M388 0V120',
 '16-2':'M0 210L797 355',
 '24-0':'M486 120H734m-22 -14 22 14 -22 14',
 '24-1':'M456 224H699m-22 -14 22 14 -22 14',
 '25-1':'M0 404L391 195M794 399L474 195',
 '27-1':'M0 419L476 210',
 '28-1':'M391 211H655m-22 -14 22 14 -22 14',
 '29-0':'M264 115H540m-22 -14 22 14 -22 14',
 '30-0':'M410 144H674m-22 -14 22 14 -22 14',
 '31-0':'M412 145H130m22 -14 -22 14 22 14',
 '32-1':'M791 440Q227 245 465 207',
 '33-3':'M285 450L435 248M523 450L435 248',
}
export function technique(s,i){
  return studies[s]?.[i]?.[0]??names[s][i]
}
export function diagram(s,i){
  const [,,x,y,X,Y]=scenes[s][i+1]
  const kind=technique(s,i)
  if(x==null)return '<path stroke="white" opacity=".55" fill="none" stroke-width="1.7" d="M267 0V450M533 0V450M0 150H800M0 300H800"/>'
  const path=studies[s]?.[i]?.[1]??paths[s+'-'+i]
  const grid=kind==='Rule of thirds'||kind==='Eye line'||kind==='Balance'
  const shape=path?'<path d="'+path+'" stroke-dasharray="9 7"/>':X!=null?'<circle cx="'+X+'" cy="'+Y+'" r="10"/>':''
  const mark=kind==='Rule of thirds'?'<path stroke-width="5" d="M'+(x<400?267:533)+' 0v450M0 '+(y<225?150:300)+'h800" opacity=".72"/>':''
  return '<path stroke="#fff" opacity="'+(grid?'.72':'.32')+'" fill="none" stroke-width="1.7" d="M267 0V450M533 0V450M0 150H800M0 300H800"/>'+
   '<g stroke="#ffa16d" stroke-width="3.5" fill="none" stroke-linejoin="round">'+mark+shape+
   '<circle cx="'+x+'" cy="'+y+'" r="25"/></g>'
}
