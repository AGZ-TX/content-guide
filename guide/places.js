import {frames} from './frames.js'
import {montages} from './montages.js'

const more=[
 ['Parked car',
 ['Check in','Shoot from the passenger side. Leave window space opposite the driver.',573,121],
 ['Pack','Frame the bag between the front seats.',476,330],
 ['Buckle','Cut just as the buckle clicks.',444,372],
 ['Garage','Use the columns as a frame around the car.',480,279]],
 ['Gym',
 ['Recover','Stay low between sets. Catch the breath.',376,90],
 ['Curl','Get the whole lift, from shoes to weights.',401,180],
 ['Grip','Hold on the knuckles as the grip tightens.',343,192],
 ['Racks','Frame the lifter between the dumbbells.',453,249]],
 ['Kitchen',
 ['Morning','Frame above the counter so the worktop leads toward the face.',390,122],
 ['Pour','Shoot straight down. Keep the cup still.',452,206],
 ['Steam','Focus on the rim. Leave space for steam.',360,288,407,99],
 ['Room','Frame the island through the next room.',505,248]],
 ['Hotel',
 ['Recap','Sit between the lamp and the skyline.',419,98],
 ['Fold','Look over a shoulder into the suitcase.',295,186],
 ['Zip','Track the pull for one short beat.',478,394],
 ['Night','Balance the bed against the window.',482,216]],
 ['Office',
 ['Listen','Keep a sliver of the speaker in front.',468,141,222,143],
 ['Plan','Keep both people on either side of the idea.',619,124],
 ['Peel','Catch the corner lifting off the pad.',431,279],
 ['Team','Line up glass frames around the meeting.',505,248]],
 ['Shop',
 ['Find','Place the face on the left third to reveal the shop on the right.',292,120],
 ['Browse','Shoot along the shelf at elbow height.',509,276],
 ['Choose','Hold the frame as one color emerges.',428,287],
 ['Aisle','Let the shelves converge just past the shopper.',433,248]]
]
const light=[
 ['Turn toward the café window.','Keep the phone out of window glare.','Tilt the screen until reflections clear.','Step sideways to soften glass reflections.'],
 ['Put the sun behind one shoulder.','Let the low sun rake across the path.','Use side light to bring out the gravel.','Hold detail in the sky. Let the foreground go dark.'],
 ['Switch off the ceiling light.','Move the bench beside a window.','Angle the tool until one edge catches light.','Leave a warm lamp on in the cooler room.'],
 ['Stand just inside the platform shade.','Cross one bright strip of sunlight.','Shade the reader with your body.','Keep texture in the bright roof panels.'],
 ['Park facing open shade for soft windshield light.','Open a side door to light the bag.','Turn the buckle toward the side window.','Shoot at dusk while the sky still has color.'],
 ['Sit beside a high window.','Stand sideways to the window for definition.','Let light skim across the chalk.','Keep the bright window just outside the frame.'],
 ['Use the window as your main light.','Keep your shadow off the cup.','Place a dark surface behind the backlit steam.','Expose for the sunlit counter.'],
 ['Bring the bedside lamp close to your face.','Aim the lamp across the folds.','Turn the zipper to catch a glint.','Shoot before the sky loses its blue.'],
 ['Turn the listener toward soft daylight.','Angle the board away from window glare.','Let the paper cast a small shadow.','Move off axis to hide your reflection.'],
 ['Face the storefront for natural skin tones.','Step out from directly under a spotlight.','Tilt glossy sleeves away from ceiling lights.','Keep the far window from blowing out.']
]
more.push(
 ['Beach',
 ['Talk','Set the sea near the lower third, clear of the chin.',572,127,721,132],
 ['Walk','Walk along wet sand. Include the reflection.',384,246,383,382],
 ['Foam','Point straight down as the wave rolls in.',393,219],
 ['Headland','Follow the shoreline into the distance.',214,283,478,114]],
 ['Forest',
 ['Pause','Face the clearing with trees behind you.',377,124],
 ['Hike','Walk between two trunks toward the lens.',364,235],
 ['Fern','Let the leaf spring back after your hand leaves.',475,245],
 ['Canopy','Set the path low. Leave room for the trees.',568,390,307,105]],
 ['City night',
 ['Street','Stand near a storefront with lights behind.',382,104],
 ['Cross','Frame the full stride against bright stripes.',479,229],
 ['Stride','Frame the cuffs and catch the heel lift.',527,347],
 ['Streetlights','Follow the trees toward the vanishing point.',205,399,436,239]],
 ['Grassland',
 ['Breeze','Leave the road open over one shoulder.',546,115,91,250],
 ['Ridge','Drop low enough to separate the walker from grass.',490,252],
 ['Grass','Move alongside the hand at seed height.',454,258],
 ['Road','Let the bend lead toward the barn.',272,415,570,263]],
 ['Snow',
 ['Cold open','Use a dark coat to stand out from the snow.',400,124],
 ['Sled','Include the whole sled and its tracks.',338,254,573,292],
 ['Powder','Hold on the spray after the glove passes.',457,286],
 ['Peaks','Use the roof for scale below the ridge.',226,348,398,146]],
 ['Lake',
 ['Reflect','Put the face on the left third with water ahead of the gaze.',302,140],
 ['Dock','Frame the pier diagonally toward the sitter.',163,386,466,246],
 ['Ripples','Wait for still water before touching it.',448,289],
 ['Mirror','Split the reflection down the middle.',397,226]]
)
light.push(
 ['Face the open sky before sunrise.','Look for a band of pink light on wet sand.','Keep the phone shadow out of the foam.','Expose for the brightest part of the clouds.'],
 ['Move out of patches of direct sun.','Wait for the walker to cross a pool of light.','Angle the leaf until the drops shine.','Aim across the beams with the sun behind a trunk.'],
 ['Face the soft light from a shop window.','Wait for light to fall across the crossing.','Use the storefront to light the white leather.','Keep detail in the brightest windows.'],
 ['Use a thin cloud as a diffuser.','Put the brightest sky behind the walker.','Shoot into low sun to light the edges.','Wait for a bright patch on the road.'],
 ['Stand in open shade facing bright snow.','Shoot across long shadows for depth.','Let the sun catch the falling crystals.','Keep the snow bright with visible texture.'],
 ['Turn until the low sun grazes one cheek.','Move until glare sits beside the figure.','Put a bright reflection behind the ripples.','Shoot in calm light before the breeze picks up.']
)
more.push(
 ['Portland',
 ['Riverbank','Leave space to look left. Balance the tower on the right.',345,122,635,100],
 ['Arches','Line up the arches. Let the walker break the symmetry.',388,240,451,141],
 ['Railing','Let the rail cut diagonally toward the hand on the right.',537,285],
 ['River','Frame the bridge against layers of trees.',334,267,609,175]],
 ['Austin',
 ['Cool down','Leave a window for the skyline.',427,104,148,199],
 ['Run','Run across the frame. Keep the lake in view.',536,256,212,252],
 ['Watch','Fill the frame with the end of the run.',519,230],
 ['Lakefront','Wrap the skyline in oak branches.',415,217]],
 ['San Francisco',
 ['Hilltop','Leave the downhill side open.',302,111,659,256],
 ['Climb','Keep houses upright to show the slope.',360,227,666,212],
 ['Coffee','Lift the cup against a distant roofline.',434,254],
 ['Downhill','Use the parked cars to lead downhill to the bay.',402,390,398,179]],
 ['New York',
 ['Corner','Let the block recede past your shoulder.',518,136,145,199],
 ['Cross','Catch a yellow cab behind the walk.',394,240],
 ['Door','Match the pull to the next interior shot.',376,221],
 ['SoHo','Look up along the fire escapes.',370,302,454,89]],
 ['Outdoor gym',
 ['Rest','Keep the bars clear of your head.',426,109],
 ['Pull-up','Leave room above the bar and below your feet.',401,112],
 ['Grip','Frame one hand against open sky.',450,163],
 ['Park','Use the shadows to lead into the bars.',241,393,470,216]],
 ['Home gym',
 ['Bench','Sit facing the open garage.',439,64],
 ['Row','Shoot side-on to show the full reach.',421,229],
 ['Weight','Cut in on the weight adjustment.',395,232],
 ['Garage','Back out through the door for the wide.',401,231]],
 ['Apartment gym',
 ['After run','Face the windows at an angle.',368,123],
 ['Run','Shoot across the belt from the side.',412,224],
 ['Stop','Cut from the finger press to slowing feet.',362,321],
 ['Skyline','Use a corner to fit the machines and view.',434,218]],
 ['Strength gym',
 ['Recover','Frame between the uprights.',384,133],
 ['Setup','Keep the plates and your whole stance in view.',402,252],
 ['Collar','Catch the collar snapping shut.',416,277],
 ['Racks','Line up the repeating uprights.',400,229]]
)
light.push(
 ['Turn toward the brightest patch of sky.','Start in shade and walk into the open.','Use sky reflections to pick out the droplets.','Expose for the mist between the hills.'],
 ['Find solid shade away from spots of sun.','Shoot across the morning light.','Turn your wrist until the glare clears.','Keep detail in the sunlit towers.'],
 ['Let fog soften the light on your face.','Use a pale house as a bounce.','Set the light cup against a darker wall.','Hold detail where the fog meets the bay.'],
 ['Face a sunlit wall across the street.','Let a bright cab pass behind a shaded figure.','Angle the handle to catch a thin highlight.','Let the upper floors catch morning light.'],
 ['Keep the sun just behind your shoulder.','Use side light to separate arms from bars.','Keep the sun behind your hand.','Film early for long diagonal shadows.'],
 ['Turn off the overhead bulb.','Place the bench across the doorway light.','Rotate the dial toward the open door.','Expose for the bench inside.'],
 ['Use the window for soft side light.','Move around until the face clears the glare.','Shield the display with your hand.','Check the mirror for bright reflections.'],
 ['Step forward until light reaches your eyes.','Let side light outline your back.','Find a thin reflection on the metal.','Check the ceiling lights for flicker.']
)
more.push(
 ['Eastbank',
 ['Warm up','Leave open water ahead of the gaze. Keep the skyline below the eyes.',408,121],
 ['Run','Shoot side-on. Leave more riverbank ahead of the runner than behind.',404,244],
 ['Start','Cut on the watch tap.',480,389],
 ['Bridges','Keep a strip of water below the skyline.',370,210]],
 ['Forest Park',
 ['Breathe','Keep fern tips below your chin.',350,127],
 ['Bridge','Walk away between the rails.',440,219],
 ['Needles','Focus on a single drop.',363,222],
 ['Trail','Let the path enter low on the right and curl into the trees.',540,311]],
 ['Pearl District',
 ['Pitch','Look into the open side of the table.',294,126],
 ['Write','Film across the laptop at wrist height.',422,270],
 ['Break','Let the hand enter after the cup settles.',254,285],
 ['Loft','Layer tables in front of the windows.',396,225]],
 ['South Waterfront',
 ['Wait','Put the face on the right third and the tram tower on the left.',490,133],
 ['Approach','Walk toward the terminal through the frame.',391,261],
 ['Cable','Tilt the phone to reflect the cables.',393,233],
 ['Tram','Hold still as the cabin crosses the hill.',236,135]],
 ['Alberta Arts',
 ['Color','Find one quiet block of color behind your face.',352,131],
 ['Pass','Move across the mural in profile.',428,247],
 ['Snap','Frame the art inside the phone.',415,218],
 ['Corner','Include the edge of the building for scale.',432,227]],
 ['Pittock',
 ['View','Balance a profile on the left third with the peak on the right.',223,103],
 ['Bench','Film over the bench toward the city.',400,265],
 ['Pour','Cut as the first drop lands.',386,334],
 ['Layers','Stack trees, towers and the distant summit.',580,175]],
 ['Rainy window',
 ['Update','Sit side-on to the rain.',364,129],
 ['Notes','Shoot down the arm toward the pen and page.',478,394],
 ['Drops','Focus on the glass. Let the trees blur.',404,203],
 ['Apartment','Back into the room for a quiet wide.',295,186]],
 ['Scenic Drive',
 ['Dusk','Keep the eyes near the upper right third. Leave the city open on the left.',456,146],
 ['Lookout','Place your silhouette against the city.',405,240],
 ['Focus','Hold on the hand turning the lens.',452,287],
 ['City grid','Follow the brightest road into the distance.',401,295]],
 ['San Jacinto',
 ['Pause','Keep the eyes high. Let branches frame the face.',449,142],
 ['Pass','Walk on the left third. Let the fountain curve toward you.',268,226],
 ['Water','Hold on the falling water.',452,287],
 ['Plaza','Leave space for people to cross.',420,246]],
 ['Streetcar',
 ['Wait','Keep the face on the right third, with the streetcar to the left.',502,135],
 ['Arrival','Stand back on the sidewalk as it passes.',592,248],
 ['Reflection','Catch the car in the dark phone screen.',406,219],
 ['Tracks','Frame the rails from the sidewalk.',441,194]],
 ['UTEP',
 ['Talk','Move sideways until the eaves frame the face without touching it.',409,134],
 ['Campus','Walk past the tallest wall for scale.',467,222],
 ['Notes','Cut on the notebook closing.',398,228],
 ['Eaves','Align a roof edge with the distant ridge.',410,191]],
 ['Mission Trail',
 ['Shade','Separate the face from the tree with a strip of pale wall.',379,114],
 ['Walk','Use the shadow edge to lead toward the approaching walker.',407,247],
 ['Design','Set the iron ring near the right third against the warm wood.',398,233],
 ['Tower','Step back to keep the walls upright.',550,113]],
 ['Rio Bosque',
 ['Trail','Keep a gap between the face and the nearest trunk.',384,130],
 ['Leave','Walk toward the cottonwoods.',416,253],
 ['Leaf','Hold one leaf against a darker patch.',451,167],
 ['Valley','Layer the trees below the mountains.',411,217]],
 ['West Side patio',
 ['Catch up','Frame the ridgeline over one shoulder.',370,125],
 ['Work','Put the face on the left third with the laptop opposite.',406,251],
 ['Ice','Catch the drops sliding down the glass.',357,268],
 ['Courtyard','Frame the hills through the patio opening.',419,166]]
)
light.push(
 ['Use sky reflected off the river.','Keep the sun off the lens with a bridge shadow.','Turn your wrist away from glare.','Save the bright streaks on the river.'],
 ['Face a break in the canopy.','Let a bright patch separate the jacket.','Backlight the drops with open sky.','Keep the bright sky out of the treetops.'],
 ['Turn your chair toward the front windows.','Angle the screen away from reflections.','Look for a thin highlight on the rim.','Hold detail in the brick by the windows.'],
 ['Use the terminal shade.','Follow the light across the glass.','Turn away from the sun to see the reflection.','Keep detail in the silver cabin.'],
 ['Avoid color bouncing onto skin from the mural.','Use cloud cover for even color.','Shade the phone screen.','Wait for the whole wall to fall into shade.'],
 ['Let the early sun touch one cheek.','Keep the sky bright behind the bench.','Shoot across the steam.','Use clear morning light for distant detail.'],
 ['Switch off mixed overhead lighting.','Keep the writing hand opposite the window.','Put darker trees behind bright drops.','Keep the window just below white.'],
 ['Start while the sky still lights your face.','Let the jacket go dark against the city.','Catch the last sky reflection on the lens.','Lock exposure before the streetlights brighten.'],
 ['Find even shade under a tree.','Keep the walk in one patch of light.','Backlight the spray against dark trees.','Use low light to separate the façades.'],
 ['Face a light wall across the street.','Keep exposure fixed as the bright car passes.','Shield the screen from the sky.','Shoot along the shadow side of the block.'],
 ['Use the overhang for soft light.','Let the sun skim the textured walls.','Move the notebook out of direct sun.','Keep detail under the projecting roofs.'],
 ['Bounce light off white plaster.','Keep harsh sun behind your shoulder.','Look for narrow side shadows on the wood.','Hold detail in the white stucco.'],
 ['Use a clear patch of shade.','Walk toward low backlight.','Angle the leaf toward the sun.','Watch for light on the treetops.'],
 ['Keep slatted shadows off your eyes.','Stay in full shade to see the screen.','Backlight the condensation.','Expose for the warm ridge beyond the patio.']
)

const scenes=[
 ['Café',
  ['Listen','Keep the eyes near the upper third. Leave space to look right.',359,151,615,136],
  ['Test','Use a blurred shoulder on the left to frame the phone on the right.',581,368,516,155],
  ['Tap','Cut to the thumb as it pauses.',424,273],
  ['Outside','Shoot through glass. Keep both faces clear.',424,278]],
 ['Outdoors',
  ['Reflect','Put the face on the right third, looking across the valley.',522,125,670,80],
  ['Walk','Keep the walker to the right with room to stride left.',459,294,181,301],
  ['Footstep','Get low. Catch the heel lifting.',369,312,509,239],
  ['Ridge','Anchor the lower left with cactus. Keep the distant peaks clear.',189,315,514,131]],
 ['Studio',
  ['Update','Face the window. Let one cheek fall into shade.',389,117,734,99],
  ['Build','Look down over the bench. Keep both hands in.',402,354],
  ['Screw','Let the screwdriver lead diagonally to the screw.',364,320],
  ['Doorway','Use the doorway to frame the desk.',473,240]],
 ['Transit',
  ['Depart','Leave platform space ahead of the gaze.',362,119,158,127],
  ['Cross','Lock the frame. Walk through the light.',429,230,178,243],
  ['Ticket','Cut in just before the card touches.',526,285],
  ['Tracks','Use the roof and rails to pull the eye into the distance.',397,257]]
]
scenes[1][0]='Mountains'
scenes.push(...more)
scenes[5][0]='Weights gym'
scenes[16][0]='Cathedral Park'
scenes[1][0]='Franklin Mountains'
const roles=['A · Voice','B · Action','C · Detail','Wide']

export {scenes,light,roles}


export const studies=[]
function study(name,entries){
  scenes.push([name,...entries.map(([label,cue,x,y])=>[label,cue,x,y])])
  light.push(entries.map(f=>f[4]))
  studies[scenes.length-1]=entries.map(f=>f.slice(5))
}
study('Desktop PC',[
 ['Explain','Rest the camera by the keyboard. Keep one screen edge beside your face.',476,173,'Turn your lit cheek toward the camera.','Rule of thirds'],
 ['Type','Look straight down. Keep the keyboard level and leave space for both hands.',387,204,'Use soft side light across the keys.','High angle','M83 88L654 73'],
 ['Enter','Skim the keys at desk height. Cut on the press.',377,289,'Light the fingertip from the side.','Detail'],
 ['Room','Back up against the opposite wall. Balance the chair with the window.',688,189,'Keep detail in the curtains.','Balance']
])
study('Laptop at night',[
 ['Profile','Frame across the laptop with city lights in the gap.',491,215,'Dim the screen until the cheek keeps its color.','Look room','M455 228L299 302'],
 ['Review','Look over the near shoulder. Show just enough of the timeline to read the action.',529,279,'Check the glass for your camera reflection.','Layers'],
 ['Close','Get down to the hinge. Cut when the last slice of light disappears.',391,282,'Lock exposure before closing the lid.','Detail'],
 ['Window','Place the sitter inside one bright pane. Keep the sofa in front.',407,223,'Expose for the lights outside.','Framing','M359 119H507V273H359Z']
])
study('PC gaming',[
 ['Reaction','Aim across the keyboard. Keep the player on the right and the game on the left.',538,176,'Keep the wall warm and the screen light neutral.','Rule of thirds'],
 ['Play','Look straight down. Leave the entire mouse sweep in frame.',511,181,'Lower screen brightness before locking exposure.','High angle','M491 213H616'],
 ['Click','Place the lens on the mat. Hold on the click while the game moves behind it.',598,298,'Use a soft light across the knuckles.','Detail'],
 ['Doorway','Shoot from the hall. Frame the player between the door and the plant.',449,163,'Keep the hallway dark for separation.','Framing','M267 66V400M591 49V400']
])

// The first four slots are the shoot list. Slots 4+ are annotated source studies.
// A source frame illustrates a composition, never the identity of a map pin.
export const sources=[]
function frameEntry(id){
  const [,,label,kind,x,y,cue,tip,path]=frames[id]
  return [label,cue,x,y,tip,kind,path]
}
function sequence(name,ids){
  sources[scenes.length]=ids
  study(name,ids.map(frameEntry))
}
sequence('Notebook',[62,42,52,60])
sequence('Co-working',[47,43,48,8])
sequence('After hours',[63,40,41,56])
sequence('Work trip',[61,58,3,45])
sequence('Street shoot',[50,54,51,12])
sequence('Dinner',[59,0,6,44])
sequence('City run',[18,17,51,24])


// Voice, action, detail, wide, opening slot, related montage ID.
// Numeric IDs are individual studies. A hyphenated ID indexes a montage beat.
const refs=[
 [59,0,6,44,1,13],['18-1',1,'41-2',13,1,18],[38,2,48,43,1,64],
 [61,'15-2',3,33,2,15],[4,'41-5','41-2','41-3',0,41],
 ['5-0',5,20,23,1,6],[59,0,6,56,2,13],[55,7,'56-5',45,1,14],
 ['12-0',43,48,8,3,12],['51-0',9,51,'51-1',1,51],
 [10,'21-6','21-3',57,0,21],['25-3',11,'25-1',36,1,25],
 ['34-3',54,'34-6',12,3,34],['23-5',36,'20-4',13,3,23],
 ['18-1',14,'41-2',1,1,18],['23-5',10,'27-3',15,3,27],
 ['36-6','36-1','37-0',16,3,36],['47-1',17,51,'47-4',1,47],
 [18,27,'41-2',24,0,10],['34-3',19,'37-0',54,1,34],
 ['22-6','22-0',20,'22-2',2,22],['5-0',21,20,'22-2',1,7],
 ['5-0',22,20,23,1,5],['5-0','7-4',20,23,3,7],
 ['36-6',27,51,24,1,36],['25-3',25,'25-1',11,1,25],
 [50,26,51,'51-1',1,35],['16-3',27,3,33,1,0],
 ['34-3',28,'34-6',26,1,34],[55,29,'41-2',13,1,23],
 [39,30,'66-1',46,1,66],[55,'23-6','41-2',31,3,23],
 ['34-0',32,51,28,1,34],['16-3','16-2',3,33,3,16],
 ['34-0',34,52,49,1,53],['34-0',35,'37-6',34,1,34],
 ['25-3',25,'20-4',36,3,25],[59,37,6,44,1,24],
 [38,2,'43-4',43,0,64],[39,30,'66-1',7,0,66],
 [40,41,2,43,0,28],[47,60,'66-1',44,2,66],
 ['12-0','12-2','0-5',53,3,65],[47,41,2,30,0,28],
 [63,46,60,7,1,56],['34-3',19,'37-0',24,1,51],
 ['13-1','13-2','13-3',37,2,13],['18-1',14,51,'47-4',1,47]
]
export const firstRef=4
export const lead=s=>firstRef+refs[s][4]
export const reelFor=s=>montages.findIndex(m=>m[4][0][0].split('-')[0]===String(refs[s][5]))
const inserts={
 '18-1':['Breath','Low angle',393,121],'41-2':['Coast','Framing',373,245],
 '15-2':['Queue','Layers',436,236],'41-5':['Roof','Framing',489,170],
 '41-3':['Road','Leading lines',421,219],'5-0':['Rest','Eye line',314,137],
 '56-5':['Arrival','Low angle',397,243],'12-0':['Listen','Look room',283,159],
 '51-0':['Counter','Balance',264,163],'51-1':['Stall','Framing',392,236],
 '21-6':['Wave','Lead room',490,229],'21-3':['Splash','Detail',477,252],
 '25-3':['Check in','Layers',395,201],'25-1':['Leaves','Contrast',518,194],
 '34-3':['Report','Layers',271,175],'34-6':['Phone','Detail',454,246],
 '23-5':['Terrace','Look room',519,184],'20-4':['Palms','Low angle',338,204],
 '27-3':['Spray','Detail',371,234],'36-6':['Reaction','Eye line',475,144],
 '36-1':['Ride','Framing',433,230],'37-0':['Wheel','Low angle',516,322],
 '47-1':['Greeting','Look room',490,157],'47-4':['Start','Contrast',395,279],
 '22-6':['Recover','Balance',246,175],'22-0':['Press','Low angle',344,176],
 '22-2':['Bay','Framing',399,213],'7-4':['Floor','Low angle',348,240],
 '16-3':['Transit','Low angle',393,162],'66-1':['Pen','Detail',373,244],
 '23-6':['Pause','Scale',564,198],'34-0':['Trees','Layers',407,139],
 '16-2':['Depart','Leading lines',486,241],'37-6':['Takeout','Detail',453,232],
 '43-4':['Test','High angle',435,200],'12-2':['Lean in','Layers',376,184],
 '0-5':['Sample','Detail',403,308],'13-1':['Diner','Eye line',374,153],
 '13-2':['Server','Layers',274,201],'13-3':['Plate','Detail',405,226]
}
const beats=new Map()
montages.forEach(([,,video,tip,list],m)=>list.forEach(([id,time,role,angle,cue],index)=>{
  beats.set(id,{video,time,tip,cue,m,index,length:list.length})
}))
refs.forEach((row,s)=>{
  const ids=sources[s]??=Array(4).fill(null)
  studies[s]??=[]
  for(const id of row.slice(0,4)){
    const beat=beats.get(id)
    const [label,kind,x,y]=beat?inserts[id]:frames[id].slice(2)
    const [cue,tip,path]=beat?[beat.cue,beat.tip]:frames[id].slice(6)
    ids.push(id)
    scenes[s].push([label,cue,x,y])
    light[s].push(tip)
    studies[s][ids.length-1]=[kind,path]
  }
})
export function credit(video,time){
  const sec=Math.floor(time)
  return {stamp:Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),
    url:'https://www.youtube.com/watch?v='+video+'&t='+sec+'s'}
}
export function source(s,i){
  const id=sources[s][i]
  if(id==null)return null
  const beat=beats.get(id)
  return {id,...(beat?credit(beat.video,beat.time):credit(...frames[id]))}
}
export function paintBeat(node,m,index,prefix=''){
  const length=montages[m][4].length
  node.style.backgroundImage='url('+prefix+'reels/'+m+'.webp)'
  node.style.backgroundSize=length*100+'% 100%'
  node.style.backgroundPosition=(index/(length-1)*100)+'% center'
}
export function paint(node,s,i,prefix=''){
  const frame=source(s,i)
  const beat=beats.get(frame?.id)
  if(beat)return paintBeat(node,beat.m,beat.index,prefix)
  node.style.backgroundImage='url('+prefix+(frame?'daniel/'+frame.id+'.webp':'assets/'+s+'.webp?grade=2')+')'
  node.style.backgroundSize=frame?'cover':'202% 202%'
  node.style.backgroundPosition=frame?'center':(i%2?'99.5%':'0.5%')+' '+(i>1?'99.5%':'0.5%')
}


// Translate the framing to the scouting point without claiming the source was shot there.
const localTips={
 1:'Keep a gap between the runner and the Franklin ridgeline. Try early side light.',
 16:'At Cathedral Park, frame two walkers under separate arches from the shade.',
 24:'On the Eastbank, let a bike cross the river view in soft morning light.',
 25:'On the trail, use a trunk for the reveal and aim toward open shade.',
 26:'In the Pearl, put the face just inside an awning with bright pavement in front.',
 27:'From the lower station, hold the skyline still as the tram passes through.',
 28:'On Alberta, echo one mural color in a passerby. Wait for even shade.',
 29:'Use a tree to frame the view from Pittock. Keep the ridge clear of the head.',
 30:'At a café near Jamison Square, seat the editor by glass after dusk.',
 31:'At Scenic Drive, trade the tower for a peak. Keep the last strip of color.',
 32:'In the plaza, use a shaded bench as the foreground and wait for a passerby.',
 33:'From the sidewalk, use track lines to lead into the frame. Hold for the streetcar.',
 34:'Use a shaded campus arcade to frame a bright courtyard.',
 35:'Shoot past a post toward the mission. Keep texture in the sunlit plaster.',
 36:'Use a tree canopy as the upper border. Watch for a bright gap along the trail.',
 37:'Keep the table under cover and let the bright patio edge outline the group.'
}
for(const [s,tip] of Object.entries(localTips))light[s][lead(s)]=tip
light[14][lead(14)]='For snow, use a dark jacket against a clean bank. Keep texture in the whites.'
light[40][lead(40)]='Adapt this desk shot for gaming. Keep colored light on the wall and neutral light on skin.'
