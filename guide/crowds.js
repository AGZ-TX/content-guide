// Editorial planning estimates, never live attendance or opening hours.
const profiles={
  16:'Parks',24:'Trail',25:'Trail',26:'Shopping',27:'Transit',28:'Shopping',29:'Views',
  30:'Parks',1:'Trail',31:'Views',32:'Plaza',33:'Culture',34:'Campus',35:'Culture',
  36:'Reserve',37:'Parks'
}
export function crowd(id,category,weekday,hour) {
  const type=category||profiles[id]
  const weekend=weekday>=6
  const rush=(hour>=7&&hour<9)||(hour>=16&&hour<19)
  const midday=hour>=11&&hour<15
  const peak=hour>=17&&hour<21
  let n=2
  switch(type){
    case 'Trail': n=weekend&&hour<14?4:rush?3:2;break
    case 'Reserve': n=weekend&&hour<13?2:1;break
    case 'Coffee': n=hour<11?4:hour<16?3:2;break
    case 'Food': n=midday||peak?4:2;break
    case 'Fitness': n=rush?4:2;break
    case 'Campus': n=weekend?2:hour>=8&&hour<17?4:2;break
    case 'Transit': n=rush&&!weekend?5:3;break
    case 'Parks':case 'Water':n=(weekend?3:2)+(hour>=15&&hour<19?1:0);break
    case 'Views':n=(weekend?3:2)+(hour>=16&&hour<19?1:0);break
    case 'Shopping':case 'Plaza':n=(weekend?4:3)+(midday?1:0);break
    case 'Art':case 'Culture':case 'Design':n=hour>=10&&hour<17?(weekend?4:3):2;break
  }
  if(hour<6||hour>=22)n=1
  else if(hour>=19&&!['Food','Fitness','Transit'].includes(type))n=Math.max(1,n-1)
  return {n,label:['','Quiet','Light','Moderate','Busy','Packed'][n],stars:'★'.repeat(n)+'☆'.repeat(5-n)}
}
