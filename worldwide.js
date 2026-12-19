// Shots follow what a place offers. A specific feature wins over its wider category.
const recipes={
 Coffee:['Turn a chair toward the brightest window','Follow the cup from counter to table','Hold on the swirl as the milk settles','Frame your table through the café entrance'],
 Food:['Put soft window light across your face','Follow the plate from the side as it lands','Catch the first cut or the steam rising','Set the table in the foreground with the room beyond'],
 Shopping:['Give a one-line pick at the edge of the aisle','Follow a hand choosing between two items','Fill the frame with one texture or label','Let the shelves lead to a shopper on the far third'],
 Culture:['Frame your first reaction beside the entrance','Reveal the hall as you pass a doorway','Pick a detail in the lettering or trim','Keep the façade level and leave space for an arrival'],
 Design:['Offset your profile against a clean wall','Cross a seam between shade and light','Isolate the join between two materials','Shoot across the corner to show both faces of the building'],
 Fitness:['Catch your breath beside the training area','Hold a side view for one complete rep','Cut on the grip tightening or a lace pulling','Use repeating equipment to lead into the workout'],
 Art:['Keep your silhouette clear of the artwork','Reveal the piece from behind a foreground edge','Match a color in the artwork to your clothes','Use a distant figure to give the artwork scale'],
 Transit:['Give a route update away from the platform edge','From a fixed spot let the vehicle cross your frame','Catch a route number or a hand on a bag','Let the shelter roof guide the eye toward the departure'],
 Views:['Place the skyline beside your face in soft light','Step aside to reveal the far ridge','Zoom in on one landmark in the distance','Layer a near edge, the valley and a strip of sky'],
 Water:['Use reflected light with the shore behind you','Follow a walk along the bank with room ahead','Hold the glints on a single ripple','Level the horizon and use the shoreline as a diagonal'],
 Parks:['Turn toward a gap in the canopy','Step between patches of sun across the path','Hold still on a leaf moving in the breeze','Place a small figure beyond a foreground branch'],
 books:['Give a book pick in the window light','Slide one book out of the row','Focus on a thumb turning the page','Shoot down an aisle with a reader on a third'],
 beach:['Use open shade with the sea over one shoulder','Walk across the retreating waterline','Track foam tracing a curve in the sand','Keep the horizon level above a diagonal shoreline'],
 bridge:['Keep the span clear of your head','Walk through a gap between supports','Follow the pattern in a railing shadow','Let the deck lead toward the far bank'],
 trail:['Give a trail update beside open shade','Disappear around a bend in one uninterrupted take','Hold a low angle as a shoe passes','Frame the path between two layers of terrain'],
 square:['Talk from the shade with the square in view','Let a walker pass across the far third','Pick out a shadow moving over the paving','Frame the plaza from a corner with an open foreground'],
 gym_out:['Record a rest break looking toward open sky','Hold a full set in profile between two uprights','Catch chalk or a grip at bar height','Balance the bars against a clean patch of sky'],
 landmark:['Give your reaction with the landmark to one side','Reveal the landmark behind a passing figure','Isolate one ornament against a clean background','Scale the landmark with a person low in frame'],
 street:['Find an uncluttered patch of shade for an intro','Walk into the far third and leave room ahead','Match a moving shadow to your next cut','Frame the approach with a near edge for depth']
}
const feature={
 library:'books',bookshop:'books',beach:'beach',pier:'bridge',footbridge:'bridge',nature_reserve:'trail',national_park:'trail',
 hiking:'trail',fitness_station:'gym_out',monument:'landmark',memorial:'landmark',tower:'landmark',castle:'landmark',
 church:'landmark',cathedral:'landmark',fountain:'square',plaza:'square',marketplace:'Shopping',gallery:'Art'
}
export const recipeFor=({kind,category})=>recipes[feature[kind]||kind]||recipes[category]||recipes.street
export function coordinates(text){
 const pair=text.trim().split(/[,\s]+/)
 if(pair.length!==2||!pair.every(n=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(n)))return null
 const [lat,lng]=pair.map(Number)
 return Math.abs(lat)<=85 && Math.abs(lng)<=180 ? {lat,lng} : null
}
// Bound the number of tiles at high latitudes and wrap across the date line.
export function surveyTiles(p,r){
 const z=16384, lat=p.lat*Math.PI/180
 const x=(p.lng+180)/360*z,y=(1-Math.asinh(Math.tan(lat))/Math.PI)/2*z
 const span=Math.min(3.45,r*z/(40075017*Math.cos(lat)))
 const jobs=[]
 for(let i=Math.floor(x-span);i<=x+span;i++)
  for(let j=Math.max(0,Math.floor(y-span));j<=Math.min(z-1,Math.floor(y+span));j++)
   jobs.push([(i+z)%z,j])
 return jobs.sort(([a,b],[c,d])=>Math.hypot(a-x+.5,b-y+.5)-Math.hypot(c-x+.5,d-y+.5))
}

// Use the same screen-space budget in dense downtowns and on a tilted coast.
// Interleave map cells before adding a second stop in any one cell.
export function spread(rows,width,height){
 const cols=Math.max(2,Math.ceil(width/180)), rowsHigh=Math.max(2,Math.ceil(height/180))
 const limit=Math.min(24,Math.max(8,Math.round(width*height/34000)))
 const cells=new Map(),result=[],seen=new Map()
 for(const row of rows){
   const {x,y}=row
   if(!(x>=22&&x<=width-22&&y>=22&&y<=height-22))continue
   const key=Math.floor(x/width*cols)+cols*Math.floor(y/height*rowsHigh)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(row)
 }
 const distance=r=>Math.hypot(r.x-width/2,r.y-height/2)
 const sorted=[...cells.values()]
 for(const group of sorted)group.sort((a,b)=>a.priority-b.priority||distance(a)-distance(b))
 sorted.sort((a,b)=>a[0].priority-b[0].priority||distance(a[0])-distance(b[0]))
 while(sorted.length&&result.length<limit){
   for(let i=0;i<sorted.length && result.length<limit;){
     const group=sorted[i]
     // Let another type surface when a single layer dominates this zoom.
     if(result.length>0){
       const alt=group.findIndex(r=>!r.region&&(seen.get(r.category)||0)<2)
       if(alt>0&&group[0].priority>0&&(seen.get(group[0].category)||0)>=2)
         group.unshift(...group.splice(alt,1))
     }
     while(group.length){
       const r=group.shift()
       if(result.some(q=>Math.hypot(q.x-r.x,q.y-r.y)<(r.region||q.region?82:58)))continue
       seen.set(r.category,(seen.get(r.category)||0)+1)
       result.push(r)
       break
     }
     if(!group.length)sorted.splice(i,1)
     else i++
   }
 }
 return result
}

export function mapFeature(layer,properties,groupOf){
 const name=properties['name:en']||properties.name
 const base=properties.class,kind=properties.subclass||base||layer
 if(!name||['private','no'].includes(properties.access))return
 if(layer==='place'){
   const rank=['city','town','suburb','village','neighbourhood','quarter','hamlet'].indexOf(base)
   if(rank>=0)return {name,region:true,kind:base,priority:10+rank+Math.min(9,+properties.rank||0)/10}
   return
 }
 const category=groupOf(kind,base)||(layer==='park'?'Parks':layer==='mountain_peak'?'Views':null)
 if(category)return {name,kind,category,priority:['Water','Views','Art','Culture'].includes(category)?1:category==='Parks'?3:2}
}
