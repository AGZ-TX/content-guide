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


// Apparent vertical angle in degrees, including Earth curvature.
export const angle = (rise, d) => Math.atan2(rise - d*d/12742000, d)*180/Math.PI;

// Equally spaced ground samples including both endpoints. No assumed
// height for landmarks without mapped dimensions. Test the middle of
// a known building so a tiny sliver of roof cannot qualify.
export function terrainView(h, distance, type, height = 0) {
  const n = h.length-1;
  if (n < 4 || !Number.isFinite(distance) || distance <= 0 ||
      !Number.isFinite(height) || height < 0 || h.some(z => !Number.isFinite(z)))
    return {clear:false, missing:true};
  const eye = h[0]+1.6;
  const pitch = angle(h[n]+height/2-eye, distance);
  const ridge = type === 'Terrain' || type === 'Peak';
  // A low rise on an otherwise flat skyline is a weak mountain backdrop.
  if (ridge && pitch < 1) return {clear:false};
  for (let i=1; i<n; i++) {
    const d = distance*i/n;
    // Taper the allowance as the ray meets a ground-level target.
    const slope = angle(h[i]-eye + 0.8*(1-i/n), d);
    if (slope >= pitch) return {clear:false};
    // Require visible relief over foreground ridges, excluding the
    // final approach where the mountain itself fills the frame.
    if (ridge && i/n <= 0.75 && pitch-slope < 0.6) return {clear:false};
  }
  return {clear:true, pitch};
}
