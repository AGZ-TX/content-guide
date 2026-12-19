// Camera bearings point from the camera through the subject. The subject faces back.
export function compass(a) {
  return ['N','NE','E','SE','S','SW','W','NW'][Math.round((a+360)/45)%8]
}
export function planLight({a,h,blocked}, scene, side, locked) {
  const people=scene==='people'
  let angle, title, cue
  if(h<=-6){
    title='Night'
    cue=people?'Face a soft light':'Frame a lit street'
  } else if(h<=0){
    title='Twilight'
    cue=people?'Face the open sky':'Keep the sky in frame'
  } else if(blocked){
    title='Ridge shade likely'
    cue=people?'Face the open sky':'Frame the lit ridge'
  } else if(!people){
    title=h<10?'Low sun':'Side light'
    angle=90
    cue=h>=45?'Protect bright highlights':'Use shadows for depth'
  } else if(h>=45){
    title='High sun'
    cue='Find open shade'
    angle=55
  } else if(h<15){
    title='Low sun'
    cue='Rim light · expose for skin'
    angle=50
  } else {
    title='Angled sun'
    cue='Light one cheek'
    angle=130
  }
  const camera=locked??(angle===undefined?null:(a+side*angle+360)%360)
  if(locked!=null&&h>0&&!blocked){
    const diff=Math.abs(((a-locked+540)%360)-180)
    if(diff<35)cue=people?'Backlit · protect faces':'Shield the lens'
    else if(people&&h>=45)cue='Find open shade'
    else if(diff>140)cue=people?'Watch for squinting':'Front light'
    else cue=people?'Check both cheeks':'Use shadows for depth'
  }
  return {title,cue,camera}
}

export function relativeBearing(heading, rotation){
  return ((heading-rotation)%360+540)%360-180
}
