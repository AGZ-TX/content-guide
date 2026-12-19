import {recipeFor} from './worldwide.js'
// In checklist order: voice, action, detail, establishing shot.
const prompts = {
  16:['Talk in the shade of a pier','Walk across a gap in the arches','Follow a hand along the railing','Frame two walkers under separate arches'],
  24:['Pause with the skyline over one shoulder','Let a bike cross the lower third','Catch a wheel passing a path marking','Follow the river with the path in frame'],
  25:['Give a trail update in open shade','Step out from behind a tree','Skim past a fern at leaf height','Frame the trail between two trunks'],
  26:['Walk and talk along the brick wall','Cross a storefront reflection','Catch a door handle turning','Line up the street with the awnings'],
  27:['React as the tram passes overhead','Let the tram drift across the skyline','Catch a foot landing on a platform arrow','Use the cables to lead into the hills'],
  28:['Speak beside the quiet edge of a mural','Match a passing color to the wall','Find the texture of a brushstroke','Show the mural across the street'],
  29:['Turn in profile toward the view','Step into a gap in the skyline','Frame one rooftop through branches','Keep a small figure below the horizon'],
  30:['Give an update in window light','Open the laptop in profile','Catch the first pen stroke','Frame the square through café glass'],
  1:['Catch your breath in side light','Walk along the left third of the trail','Catch gravel moving underfoot','Keep the ridge clear above the hiker'],
  31:['Turn in profile against the sunset','Step up to the overlook','Isolate a row of city lights','Balance the skyline against open sky'],
  32:['Talk beside a shaded tree','Let a walker cross the plaza','Catch a reflection in the fountain','Frame the square from a shaded edge'],
  33:['Give an update by the stop','Follow a streetcar from the sidewalk','Catch a shoe crossing a paving seam','Use the rails to lead into the street'],
  34:['Talk under a shaded arcade','Let a walker pass between columns','Follow a pen across a notebook','Frame the courtyard from a doorway'],
  35:['Give an update in the shade','Walk past a courtyard column','Catch side light on the plaster','Frame the façade past a gate'],
  36:['Pause in a clearing for an update','Step into a gap between trees','Backlight a leaf against the trail','Frame the path under the canopy'],
  37:['Talk across a patio table','Slide a chair into the foreground','Film a hand reaching for a cup','Layer the table against the street'],
}
export function missionId(row){
 // Preserve the existing checklist keys for the 16 guide locations.
 return row.key ?? row.sceneId ?? ('poi:'+row.p.lat.toFixed(5)+','+row.p.lng.toFixed(5)+':'+encodeURIComponent(row.name))
}
export function mission(row,done){
 const id=missionId(row)
 const tasks=prompts[row.sceneId]??recipeFor(row)
 const captured=tasks.map((_,i)=>!!done[id+'-'+i])
 const next=[3,1,2,0].find(i=>!captured[i])
 return {id,tasks,captured,next,count:captured.filter(Boolean).length}
}
export function readList(){
 try{
  const value=JSON.parse(localStorage.getItem('vlog-list'))
  if(value && typeof value==='object'&&!Array.isArray(value))return value
 }catch{}
 return {}
}

// Point features from OpenStreetMap via OpenFreeMap. Reference numbers select
// a compositional study. They do not identify where its source was filmed.
const locations=[
 [100,"Powell’s City of Books",45.52333,-122.68164,41,'Shopping',2,'Give a book pick by the window','Track a hand along a shelf','Focus on the first page turning','Look down an aisle past a stack of books'],
 [101,'Portland Union Station',45.52897,-122.67701,3,'Transit',3,'Share the plan with the tower behind you','Follow a suitcase toward the entrance','Catch a wheel crossing a paving seam','Leave sky above the clock tower'],
 [102,'Portland Saturday Market',45.52272,-122.66979,9,'Shopping',2,'Give a find of the day in open shade','Move past two stalls at walking speed','Show a purchase changing hands','Use the canopy edges as leading lines'],
 [103,'Portland Art Museum',45.51655,-122.68341,34,'Culture',3,'Talk beside a shaded wall','Cross the museum frontage in profile','Isolate a reflection in the glass','Frame the entrance through the trees'],
 [104,'Central Library',45.51916,-122.68322,41,'Culture',3,'Record a quiet recap outside','Follow your bag up the steps','Trace a line in your notes','Hold the façade with a reader for scale'],
 [105,'Ira Keller Fountain',45.51274,-122.67910,15,'Water',4,'Record off to one side of the water','Let a figure pass the concrete tiers','Catch light on a ripple or stone edge','Stack the terraces from a side angle'],
 [106,'OMSI riverfront',45.50835,-122.66566,24,'Water',4,'Talk with the river on the open third','Follow a bike along the esplanade','Frame the wake of a boat','Layer the bridge behind the river path'],
 [107,'Hollywood Theatre',45.53544,-122.62061,12,'Culture',3,'Give a film pick under soft spill light','Walk into the glow of the marquee','Isolate one lit letter','Frame the signs above passing traffic'],
 [108,'Portland Rock Gym',45.52321,-122.65394,23,'Fitness',2,'Give a climbing goal beside the wall','Film one move from a clear side angle','Get close to chalk on fingertips','Show the full route from outside the landing area'],
 [109,'Stumptown · Division',45.50543,-122.61556,0,'Coffee',1,'Give a work update in window light','Unpack the laptop across the table','Catch steam against a dark surface','Balance the window and the workspace'],
 [110,'Kennedy School',45.56448,-122.62998,7,'Design',3,'Give a check-in by the entrance','Follow a turn down a corridor','Pick out one vintage door detail','Use repeated windows to lead to a person'],
 [111,'Mississippi Studios',45.55145,-122.67585,12,'Culture',2,'Speak from the quiet end of the block','Walk past the venue sign at dusk','Catch a reflection in the door','Frame the block as the lights come on'],
 [112,'Sellwood Riverfront',45.46658,-122.66350,15,'Water',3,'Frame a profile against the river','Let a walker enter from behind a tree','Catch a reflection breaking up','Leave space for the river bend'],
 [113,'Crystal Springs Garden',45.47861,-122.63600,36,'Parks',4,'Record a pause under the canopy','Let a branch reveal a person on the path','Isolate a petal against dark leaves','Frame the pond through foliage'],
 [114,'Providence Park',45.52153,-122.69182,47,'Fitness',3,'Give a pre-run update by the stadium','Track a jog along the façade','Catch a lace pull before the start','Let the stadium dwarf the runner'],
 [115,'Ladd Circle',45.50854,-122.64942,26,'Design',3,'Frame an update under the trees','Follow a cyclist around the curve','Hold a low shot of a garden edge','Use a diagonal street as the vanishing line'],
 [200,'El Paso Union Depot',31.75737,-106.49592,3,'Transit',3,'Give a departure update by the station','Track a travel bag up to the door','Tighten on a handle sliding up','Frame the tower above the forecourt'],
 [201,'Plaza Theatre',31.75899,-106.48968,12,'Culture',3,'Give an evening intro beside the marquee','Walk through a pool of sign light','Catch the glow reflected in glass','Hold the whole marquee from across the street'],
 [202,'El Paso Museum of Art',31.75852,-106.49031,34,'Culture',3,'Talk beside a shadow line on the wall','Let a figure cross the entrance','Isolate one metal edge against the sky','Balance the building with the open plaza'],
 [203,'Southwest University Park',31.75910,-106.49252,47,'Fitness',3,'Give a game-day intro outside the gates','Track someone walking the perimeter','Catch a hand adjusting a cap','Frame the ballpark behind a corner sign'],
 [204,'Coffee Box · Downtown',31.76039,-106.48871,0,'Coffee',2,'Share one idea with the café behind you','Carry a cup from counter to table','Catch the lid snapping into place','Show the container forms against downtown'],
 [205,'El Paso Main Library',31.76058,-106.49059,41,'Culture',2,'Record a research question outside','Lay out a book and your notes','Focus on one word being underlined','Frame the entry with the approach in view'],
 [206,'International Museum of Art',31.77075,-106.48187,35,'Design',3,'Talk with one column behind your shoulder','Climb the stairs on the far third','Pick out an architectural relief','Angle across the steps toward the façade'],
 [207,'Chamizal National Memorial',31.76726,-106.45476,28,'Art',3,'Record an intro from the edge of the plaza','Walk past a band of mural color','Isolate a painted shape or texture','Give the mural space around a small figure'],
 [208,'El Paso County Coliseum',31.76653,-106.44314,19,'Culture',2,'Set the scene under open sky','Follow a walk toward the doors','Catch the edge of a ticket in hand','Use the venue roofline above the entrance'],
 [209,'Ascarate Flea Market',31.76161,-106.40565,9,'Shopping',1,'Show one find near the edge of a stall','Pan along a row of objects','Isolate a price tag beside the item','Let the aisle lead toward the far tents'],
 [210,'Sun Bowl Stadium',31.77336,-106.50794,1,'Fitness',4,'Give a training update facing open shade','Follow an uphill walk toward the stadium','Catch one shoe landing on a step','Frame the stadium against the mountain'],
 [211,'Mining Minds sculpture',31.76872,-106.50751,28,'Art',2,'Keep the sculpture beside your profile','Walk across the base for scale','Look up at the shape against the sky','Separate the silhouette from nearby buildings'],
 [212,'McKelligon Canyon Amphitheatre',31.83750,-106.48466,1,'Views',5,'Talk in shade with the slope behind you','Walk a diagonal through the canyon view','Show the stone texture in side light','Layer the venue beneath the cliff line'],
 [213,'El Paso Museum of Archaeology',31.90365,-106.44903,13,'Culture',3,'Give a trail intro near the entrance','Walk past a foreground desert plant','Backlight a spine without touching it','Hold the desert garden below the ridge'],
 [214,'Topgolf · El Paso',31.81113,-106.52413,20,'Fitness',2,'Set a goal from the seating area','Frame one swing from behind the safety line','Catch a glove fastening','Hold the lit targets beyond the bay'],
 [215,'Mission Valley Transit Center',31.69256,-106.32816,33,'Transit',1,'Give a route update beside a shelter','Let a bus pass across a static frame','Isolate a route number on the sign','Follow the roofline toward the bus bays'],
 [116, "Paul Bunyan Statue", 45.58383, -122.68661, 28, "Art", 2, "React with the statue over one shoulder", "Walk beneath the figure for scale", "Isolate the axe against blue sky", "Shoot up from the edge of the plaza"],
 [117, "St. Johns Theater & Pub", 45.58862, -122.75157, 12, "Culture", 3, "Give a dusk intro by the sign", "Pass beneath the entrance lights", "Frame one curve of the dome", "Balance the dome against open sky"],
 [118, "Revolutions Bookshop", 45.59082, -122.75531, 41, "Shopping", 1, "Pitch your next read outside", "Pull a book from the middle shelf", "Find the texture of a worn spine", "Use the window display as a frame"],
 [119, "Peninsula Park Rose Garden", 45.56712, -122.67361, 36, "Parks", 4, "Talk in dapple-free edge shade", "Cross the rose rows in profile", "Fill one corner with a bloom", "Let the paths converge at the fountain"],
 [120, "Jarrett Grove street painting", 45.56445, -122.63709, 28, "Art", 2, "Introduce the colors from the curb", "Follow a wheel across the pattern", "Pick out a brush edge from the sidewalk", "Look diagonally across the painted intersection"],
 [121, "Merlo Field", 45.57472, -122.72723, 47, "Fitness", 2, "Record a pre-match prediction", "Track a warm-up along the fence", "Tighten on a boot touching the ball", "Layer the net against the stands"],
 [122, "Kenton Library", 45.58281, -122.68646, 41, "Culture", 1, "Give a reading goal by the door", "Walk past the library windows", "Catch a bookmark sliding in", "Hold the neighborhood around the entrance"],
 [123, "Kennedy School Theater", 45.56491, -122.63015, 12, "Culture", 2, "Record your review outside the screening", "Walk out into the hall", "Focus on a ticket fold", "Find a diagonal through the empty seats"],
 [124, "Sisters Coffee · Pearl", 45.53088, -122.6843, 0, "Coffee", 2, "Give a morning update beside the window", "Follow the cup from the bar to your seat", "Catch light on the rim of the mug", "Frame the street through the café glass"],
 [125, "Case Study Coffee · Northwest", 45.5328, -122.69854, 0, "Coffee", 1, "Outline the work session by glass", "Carry the laptop to the window", "Catch an espresso swirl from above", "Use a chair back in the foreground"],
 [126, "Moda Center", 45.53158, -122.66683, 19, "Culture", 3, "Give an arena intro from the plaza", "Follow a fan heading toward the doors", "Isolate one reflection in the glass", "Leave sky above the curved roof"],
 [127, "Ground Kontrol", 45.52405, -122.67563, 40, "Culture", 2, "Face the glow of an arcade cabinet", "Follow a player from game to game", "Focus on fingers over the buttons", "Layer silhouettes down a lit aisle"],
 [128, "Portland Oregon sign", 45.52336, -122.6705, 12, "Design", 4, "Talk with the sign over your shoulder", "Wait for a cyclist to pass the sign", "Isolate the stag against dusk", "Fit the roofline and river into one shot"],
 [129, "Burnside Skatepark", 45.52297, -122.66343, 20, "Fitness", 3, "Interview a skater off the riding line", "Pan with one complete run", "Catch a truck grinding from the perimeter", "Hold a wide beneath the bridge"],
 [130, "Voodoo Doughnut · Old Town", 45.52266, -122.67311, 46, "Food", 2, "Give the first bite reaction", "Carry the box out of the shop", "Lift the lid toward the lens", "Place the storefront behind the box"],
 [131, "Lan Su Chinese Garden", 45.52565, -122.67297, 15, "Parks", 4, "Speak by a shaded opening", "Cross a garden walkway slowly", "Catch a roofline in the pond", "Frame a pavilion through a doorway"],
 [132, "Portland Japanese Garden", 45.51882, -122.7081, 25, "Parks", 5, "Record a quiet reflection outside", "Reveal a path from behind a branch", "Hold a close shot of moss in shade", "Place a canopy above the winding path"],
 [133, "International Rose Test Garden", 45.51933, -122.70511, 29, "Views", 4, "Give a hillside update in soft light", "Walk between rows toward the skyline", "Backlight the edge of a rose", "Layer roses and the distant city"],
 [134, "World Forestry Center", 45.51083, -122.71831, 11, "Culture", 2, "Talk at the edge of the trees", "Walk from shade toward the building", "Look for grain on an exposed beam", "Set the architecture among dark trunks"],
 [135, "Council Crest", 45.49871, -122.70809, 31, "Views", 4, "Give a hilltop weather update", "Let a silhouette enter the overlook", "Zoom into a sliver of skyline", "Hold several layers of distant hills"],
 [136, "Marquam Nature Park", 45.49354, -122.69084, 25, "Trail", 3, "Talk beneath a break in the canopy", "Follow a bend at ankle height", "Catch the shadow of a moving fern", "Use the slope to show the trail climbing"],
 [137, "Portlandia sculpture", 45.51576, -122.679, 28, "Art", 3, "Frame an introduction looking upward", "Move past the façade for parallax", "Isolate the reaching hand", "Fit the copper figure above a tiny walker"],
 [138, "Tom McCall Waterfront", 45.52012, -122.67054, 24, "Water", 4, "Give a riverside recap in profile", "Follow a boat through the bridge span", "Catch a line of sparkling water", "Hold the downtown edge along the river"],
 [139, "PSU Farmers Market", 45.51227, -122.68485, 9, "Shopping", 2, "Describe one ingredient in shade", "Follow a basket between stands", "Catch a bunch landing in a bag", "Let the trees frame the rows of tents"],
 [140, "Portland State campus", 45.51181, -122.68612, 34, "Campus", 3, "Talk on a bench facing open sky", "Pass through a campus walkway", "Close a laptop before standing", "Stack the tree trunks along the blocks"],
 [141, "Oregon Rail Heritage Center", 45.50728, -122.66162, 3, "Culture", 3, "Speak alongside a locomotive", "Track a walk parallel to the engine", "Frame a wheel and connecting rod", "Use a small figure to show the engine size"],
 [142, "Aladdin Theater", 45.50069, -122.65459, 12, "Culture", 2, "Give a pre-show thought outside", "Walk across the lit entrance", "Focus on a bulb at the sign edge", "Layer traffic below the theater name"],
 [143, "Heroic Barbell", 45.50243, -122.65743, 23, "Fitness", 1, "Record a goal between sets", "Frame a full lift from the side", "Catch the plate sliding onto the bar", "Line up the racks behind the lifter"],
 [144, "Creston Skatepark", 45.49671, -122.61536, 20, "Fitness", 2, "Give a run recap near the edge", "Hold a rider through the whole turn", "Track a wheel shadow on concrete", "Use the curve of a bowl as foreground"],
 [145, "Laurelhurst Theater", 45.52324, -122.63752, 12, "Culture", 3, "Talk in the warm marquee spill", "Pass the box office in profile", "Fill the frame with one line of letters", "Balance two streets around the corner sign"],
 [146, "Bagdad Theater", 45.51179, -122.62542, 12, "Culture", 3, "Introduce the evening from the opposite curb", "Walk into the marquee glow", "Catch light on the door hardware", "Look up along the tall vertical sign"],
 [147, "Mount Tabor summit", 45.51232, -122.59276, 1, "Views", 4, "Give a summit update beside a tree", "Follow the last part of the climb", "Show volcanic rock at ground level", "Layer the canopy around a distant view"],
 [148, "Reed College", 45.4815, -122.63101, 34, "Campus", 3, "Talk by a shaded arch", "Cross the lawn into the buildings", "Isolate a brick pattern", "Hold a building beyond a row of trees"],
 [149, "Oaks Amusement Park", 45.47136, -122.66315, 19, "Culture", 3, "Record a ride reaction on the ground", "Follow a moving ride from outside the fence", "Catch colored bulbs turning on", "Let the rides overlap against the sky"],
 [150, "Moreland Farmers Market", 45.47527, -122.64868, 9, "Shopping", 2, "Introduce a local find by a tent", "Follow a tote through the stalls", "Get a close shot of fruit being weighed", "Use the canopy line to show the market"],
 [151, "Sellwood Moreland Library", 45.46773, -122.65279, 41, "Culture", 1, "Describe what you researched outside", "Carry your notes to a seat", "Catch light through a turning page", "Include the street and library sign"],
 [152,"Lotus Isle Park",45.60711,-122.67371,24,"Water",3,"Turn toward the soft light off the harbor","Walk the shore path with space ahead","Hold focus on a moving reflection","Layer the bank and the far shoreline behind one walker","Hayden Island"],
 [153,"Jantzen Beach Center",45.61385,-122.68279,9,"Shopping",1,"Give the errand list under a storefront overhang","Follow a tote along the shopfronts","Cut on the shopping bag handles pulling taut","Shoot down the pedestrian walkway from one end","Hayden Island"],
 [154,"Jantzen Beach Main Stop",45.61090,-122.68139,3,"Transit",1,"Give a quick trip update back from the curb","Let a bus wipe from one side of the frame to the other","Pick up the route number as the bus stops","Use the shelter edge to frame the approaching bus","Hayden Island"],
 [155,"Jantzen Bay Marina",45.60837,-122.67770,15,"Water",3,"From public ground put masts beside your profile","Pan with a boat across the harbor from shore","Find a sliver of sky reflected between hulls","From a permitted viewpoint stack boats against the opposite bank","Hayden Island"],
 [156,"Columbia Riverfront hotel",45.61270,-122.67545,7,"Design",2,"With permission sit sideways to a river-facing window","Pull the curtain back to reveal the river","Lock focus on a hand leaving the window latch","Expose for the water and hold the room in silhouette","Hayden Island"],
 [157,"Jantzen Beach coffee stop",45.61129,-122.68012,0,"Coffee",1,"Give the morning plan beside a café window","Match the cup lifting to a cut outside","Catch a bead of condensation running down the cup","Shoot past your drink toward the light at the door","Hayden Island"],
 [158,"Bridgeton Road",45.60344,-122.67116,45,"Street",2,"Record a walk update on the public path","Cross the frame behind a near tree","Pick out a moving patch of reflected light","Use the curve of the path as a lead into Bridgeton","Bridgeton"],
 [159,"Marine Drive Trail",45.60592,-122.68396,47,"Fitness",3,"Turn into open sky for a post-run check-in","Shoot a runner in profile from off the trail","Cut on a shoe shadow meeting a path seam","Let the trail run diagonally toward the river crossing","North Portland"],
 [160,"Expo Center MAX",45.60541,-122.68562,33,"Transit",3,"Leave open space beside your face for the train","Hold the camera still as the train slides behind the station art","Frame one hanging tag against a patch of sky","Frame the platform between the timber gates from a distance","North Portland"],
 [161,"Delta Park / Vanport MAX",45.59612,-122.68564,3,"Transit",2,"Give a transfer update with the sign off one shoulder","Follow the train doors opening from behind the safety line","Fill the frame with a fragment of the station art","Let the canopy narrow toward a distant train","North Portland"],
 [162,"Portland International Raceway",45.59505,-122.69463,47,"Fitness",2,"Give an event intro from the spectator side","From an approved viewing spot pan with one car","Follow the color of a car through a gap in the fence","Keep a bend in the lower third with stands behind","North Portland"],
 [163,"Peninsula Crossing Trail",45.60262,-122.71660,25,"Parks",3,"Pause near the edge of the tree shade","Let a runner emerge from behind a branch","Track a stripe of sunlight across a sleeve","Keep one side of the path open past a foreground trunk","North Portland"],
 [164,"Kenton historic district",45.58237,-122.68765,26,"Design",3,"Put a shop reflection on the far side of the frame","Walk from one storefront shadow into the next","Pick out an old letterform in side light","Line up the façades along Denver Avenue","Kenton"],
 [165,"Boat of Discovery",45.62174,-122.67388,28,"Art",3,"Frame your reaction clear of the boat silhouette","Reveal the artwork as you pass its edge","Trace the contour where metal meets sky","Leave the bridge in a separate layer beyond the sculpture","Vancouver waterfront"],
 [166,"Columbia River Renaissance Trail",45.62243,-122.67408,24,"Water",4,"Use the bridge as a counterweight to your face","Follow a waterfront stride with the river beside it","Catch the glint along one section of railing","Layer a passing walker against the Interstate Bridge","Vancouver waterfront"],
 [167,"Esther Short Park",45.62654,-122.67498,32,"Parks",3,"Leave the bell tower high over the opposite shoulder","Track a walk from the trees toward the plaza","Isolate a detail of the tower with a long lens","Hold a small figure at the base of the tower","Vancouver"],
 [168,"Vancouver Farmers Market",45.62731,-122.67611,9,"Shopping",2,"Show a market find in the soft light under a tent","With permission follow a purchase into a bag","Fill the frame with one repeating produce color","Shoot along the canopy edges from the end of a market row","Vancouver"],
 [169,"Vancouver Amtrak station",45.62876,-122.68661,3,"Transit",3,"Face open sky with the depot on the far third","Roll a suitcase past the camera outside the depot","Cut on a wheel crossing a paving joint","Frame the station entrance from the public approach","Vancouver"],
 [170,"Pearson Air Museum",45.62394,-122.65628,34,"Culture",3,"Deliver an arrival line beside the hangar entrance","When open follow a visitor walking under a wing","Choose a tight frame of rivets in raking light","Leave a person low in the frame to scale the hangar","Fort Vancouver"],
 [171,"Wendy Rose sculpture",45.61436,-122.65107,28,"Art",3,"Hold your profile opposite the sculpture","Reveal the figure from behind a near edge on the trail","Isolate a seam in the metal against the water","Keep a clear strip of sky above the sculpture and river","Vancouver waterfront"],
 [216, "Abraham Chavez Theatre", 31.75751, -106.49076, 34, "Design", 3, "Speak with the roofline behind you", "Cross the curve of the building", "Catch sky reflected in a glass panel", "Trace the silhouette against the city"],
 [217, "Hotel Paso del Norte", 31.75772, -106.48956, 7, "Design", 3, "Give an arrival update near the door", "Follow a bag underneath the canopy", "Isolate a brass reflection", "Stack the hotel façade above the entrance"],
 [218, "La Nube", 31.75906, -106.49082, 28, "Culture", 3, "Introduce the building beside the wall", "Walk through a patch of reflected light", "Find a repeating surface pattern", "Hold the sculptural exterior from a corner"],
 [219, "El Paso Museum of History", 31.76019, -106.49154, 19, "Culture", 2, "Give a history intro from the plaza", "Move past the digital wall", "Isolate one reflection in the display", "Frame the museum and the open plaza"],
 [220, "Mexican American Cultural Center", 31.76041, -106.49088, 34, "Culture", 3, "Record a visit recap in shade", "Cross between the building and plaza", "Look for a colored surface detail", "Frame the entrance from a low diagonal"],
 [221, "Frankie the Mountain Lion", 31.76096, -106.48887, 28, "Art", 2, "Face the lens beside the sculpture", "Circle halfway around the figure", "Get close to the surface texture", "Keep the whole silhouette clear of the trees"],
 [222, "Hotel Indigo", 31.76099, -106.48674, 7, "Design", 3, "Speak in reflected street light", "Walk past the lobby glass", "Catch a moving reflection in a letter", "Look up along the hotel corner"],
 [223, "Magoffin Home", 31.76237, -106.47707, 35, "Culture", 3, "Talk from the shaded edge of the grounds", "Follow the path toward the house", "Show the texture of a plaster corner", "Hold the low roofline against open sky"],
 [224, "Salt & Honey", 31.76474, -106.47836, 46, "Food", 2, "Give a breakfast update facing the window", "Set the plate down in profile", "Catch honey or sauce in motion", "Use the table edge to frame the meal"],
 [225, "Taconeta", 31.7649, -106.4904, 46, "Food", 2, "Give a quick first bite reaction", "Follow the tray to the table", "Catch a lime squeeze from the side", "Hold the storefront with the street in view"],
 [226, "Hal Marcus Gallery", 31.7667, -106.49511, 28, "Art", 2, "Speak beside the gallery sign", "Walk along the colored frontage", "Pull focus to a window reflection", "Frame the gallery between its neighbors"],
 [227, "Centennial Museum", 31.76936, -106.50594, 34, "Culture", 3, "Set a question beside the entrance", "Walk from shade toward sun", "Pick out a stone or tile motif", "Balance the façade with the hillside"],
 [228, "Magoffin Auditorium", 31.77082, -106.50616, 34, "Design", 3, "Give a talk recap in profile", "Follow a person across the steps", "Catch a hand on the rail", "Use the steps to lead into the doors"],
 [229, "Brave Books", 31.7725, -106.48222, 41, "Shopping", 1, "Share a recommendation by the door", "Scan a shelf over one shoulder", "Find a handwritten note or bookmark", "Use the shelves to frame a reader"],
 [230, "Kinley’s House of Coffee & Tea", 31.77366, -106.50061, 0, "Coffee", 1, "Outline a work sprint by the window", "Put headphones on in profile", "Tighten on a cup beside the trackpad", "Frame the laptop beyond a chair"],
 [231, "Upper Tom Lea overlook", 31.77475, -106.4912, 31, "Views", 4, "Give a sunset check-in in profile", "Step toward the skyline on one third", "Hold one distant tower in the haze", "Layer downtown beneath the ridge"],
 [232, "Lincoln Park murals", 31.7763, -106.44352, 28, "Art", 3, "Talk beside the edge of a painted support", "Walk between the painted columns", "Match a color across two details", "Frame the murals beneath the overpass"],
 [233, "Don Haskins Center", 31.77762, -106.50569, 19, "Culture", 2, "Speak by a shaded entrance", "Follow a friend toward the arena", "Catch light along a handrail", "Use the approach to show the building scale"],
 [234, "L & J Cafe", 31.77939, -106.44985, 46, "Food", 2, "Give a lunch recap outside", "Pass a dish across the table", "Get close to steam against a dark plate", "Hold the corner sign above the street"],
 [235, "2Ten Coffee", 31.7826, -106.46314, 0, "Coffee", 1, "Record an idea beside the glass", "Set a notebook down next to the coffee", "Follow a pen through a sketch", "Layer the cup against a working profile"],
 [236, "Bassett Place", 31.78365, -106.4118, 9, "Shopping", 1, "Give a shopping update near an entry", "Track a bag swinging beside a walker", "Catch a shop light in the glass", "Frame an aisle along its ceiling lines"],
 [237, "R-Kane Union Barbell", 31.73479, -106.32334, 23, "Fitness", 1, "Introduce the working set", "Shoot the full range of one rep", "Catch a collar locking onto the bar", "Use rack posts to frame the athlete"],
 [238, "Global Coffee Roasters", 31.73924, -106.29168, 0, "Coffee", 1, "Talk through the next milestone", "Start the timer beside a laptop", "Catch foam moving as a cup turns", "Show the whole workspace from the aisle"],
 [239, "Ascarate Lake", 31.7483, -106.40276, 15, "Water", 3, "Give a shoreline update facing soft sky", "Track a walker along the water", "Tighten on ripples crossing a reflection", "Keep the far bank below the upper third"],
 [240, "Desert Fox Cyclery", 31.74998, -106.28142, 47, "Fitness", 1, "Introduce your ride beside the bike", "Roll a bike through the doorway", "Catch the chain settling on a cog", "Frame the whole bike against the storefront"],
 [241, "TecH2O learning center", 31.80408, -106.32782, 34, "Culture", 2, "Give a research update near the entrance", "Walk beside the demonstration garden", "Look for a close detail of the water system", "Use the landscaping as a foreground layer"],
 [242, "Alamo Drafthouse · Montecillo", 31.81331, -106.51068, 12, "Culture", 2, "Give a post-film reaction outside", "Cross the sign glow after dark", "Focus on a ticket beneath the lights", "Show the cinema against the hillside"],
 [243, "Literarity Book Shop", 31.8187, -106.5179, 41, "Shopping", 1, "Read out a title at the entrance", "Follow a hand choosing between books", "Catch light on embossed lettering", "Frame two shelves around a reader"],
 [244, "Westside Library", 31.83782, -106.55786, 41, "Culture", 1, "Explain the next question outside", "Spread out your research at a desk", "Circle a date on the page", "Use the window line to frame the desk"],
 [245, "Ojo de Agua Trail", 31.86109, -106.52117, 13, "Trail", 4, "Record a breath at a shaded stop", "Climb away on the far third", "Follow a shoe shadow over rock", "Use the trail bend to show elevation"],
 [246, "Adventure Zone", 31.86458, -106.58165, 40, "Culture", 2, "Introduce a friendly challenge", "Follow a turn at an arcade game", "Catch the score changing", "Layer two rows of games in the frame"],
 [247, "Flix Brewhouse", 31.88828, -106.58075, 12, "Culture", 1, "Give a one-line review outside", "Follow a walk under the venue lights", "Catch a neon edge in glass", "Fit the sign into the evening skyline"],
 [248, "Westside Sports Complex", 31.9003, -106.5901, 20, "Fitness", 2, "State the training goal at the sideline", "Follow one sprint from the side", "Catch a foot planting at a cone", "Shoot down a field line toward the hills"],
 [249, "Supreme Bakery", 31.9063, -106.40653, 46, "Food", 1, "Give a morning update beside the shop", "Carry a bakery bag into soft light", "Pull apart a pastry over the bag", "Show the bakery front with morning shadows"],
 [250, "Veterans Recreation Center", 31.92095, -106.42041, 20, "Fitness", 1, "Record a warm-up introduction", "Hold a full stretch in profile", "Focus on a watch starting a timer", "Place the athlete beside the entry lines"],
 [251, "Chuck Heinrich trailhead", 31.93408, -106.44818, 1, "Trail", 4, "Give a trailhead intro in open shade", "Walk into the foothills on a diagonal", "Hold a desert plant against the ridge", "Keep the mountain outline above the walker"],
 // Day trips also include a locality after the four prompts.
 [300, "Grant Street Pier", 45.62374, -122.68119, 24, "Water", 4, "Face the river light with the mast behind you", "Follow a walk out along the pier", "Cut from a cable to its reflection", "Run the deck diagonally into the Columbia", "Vancouver WA"],
 [301, "Fort Vancouver", 45.6253, -122.65994, 35, "Culture", 3, "Stand on the shady side of the timber wall", "Let someone appear through the gate", "Trace the grain of one upright", "Use the fence line to draw the eye to the fort", "Vancouver WA"],
 [302, "Vancouver Land Bridge", 45.6209, -122.66656, 16, "Trail", 3, "Talk under the trees near the bend", "Let the path reveal a runner", "Track the handrail as it curves", "Use the sweeping path as a leading line", "Vancouver WA"],
 [303, "Beaverton Farmers Market", 45.48441, -122.8052, 9, "Shopping", 2, "Show what you picked up at the market edge", "Follow a tote past the stalls", "Get the fruit falling into a bag", "Layer two rows of canopies from a corner", "Beaverton"],
 [304, "The Round", 45.4907, -122.80717, 26, "Design", 3, "Give a quick update with the curve behind you", "Walk the curve past a locked camera", "Use a reflection to catch passing motion", "Offset a figure against the repeating lines", "Beaverton"],
 [305, "Tualatin Hills Nature Park", 45.49974, -122.84489, 25, "Trail", 3, "Turn toward a break in the tree cover", "Step through alternating bands of light", "Fill one corner with a wet leaf", "Frame a bend through two layers of foliage", "Beaverton"],
 [306, "Walters Cultural Arts Center", 45.52295, -122.98195, 35, "Design", 3, "Leave the roofline clear of your head", "Cross the façade under soft cloud", "Catch the light in a tall window", "Shoot from the corner to separate both walls", "Hillsboro"],
 [307, "George Rogers Park", 45.41062, -122.66182, 15, "Water", 3, "Face open water from the bank", "Follow a walk parallel to the river", "Isolate ripples between shoreline stones", "Keep the near bank low and the far bank high", "Lake Oswego"],
 [308, "Willamette Falls Viewpoint", 45.35168, -122.62625, 29, "Views", 4, "Keep the white water over your far shoulder", "Pan from a still bank to rushing water", "Pick out spray against a dark wall", "Layer industrial forms beyond the falls", "Oregon City"],
 [309, "Chehalem Cultural Center", 45.30223, -122.9751, 34, "Culture", 3, "Set up with brickwork on the far third", "Reveal the entry past a tree", "Pick a patch of sun across the masonry", "Frame the old building with a corner of lawn", "Newberg"],
 [310, "Edgefield", 45.53527, -122.40531, 7, "Design", 3, "Record a check-in at a shaded garden edge", "Follow the garden path toward the building", "Find a small painted detail beside a door", "Peek through foliage toward the long façade", "Troutdale"],
 [311, "Depot Rail Museum", 45.54103, -122.38442, 3, "Transit", 3, "Leave space for the railcar beside you", "Pass the depot from the visitor path", "Isolate a rivet in raking light", "Use the length of the railcar to show scale", "Troutdale"],
 [312, "Women’s Forum Viewpoint", 45.53478, -122.26059, 29, "Views", 5, "Place Crown Point away from your profile", "Reveal the river as you step aside", "Compress the tiny building against a ridge", "Stack headlands in the blue morning haze", "Columbia Gorge"],
 [313, "Crown Point", 45.53968, -122.24426, 31, "Views", 5, "Talk in the lee of Vista House", "Follow the curve of the overlook", "Frame a slice of river behind stonework", "Let the Columbia lead into distant cliffs", "Columbia Gorge"],
 [314, "Latourell Falls trailhead", 45.53883, -122.21777, 25, "Trail", 5, "Face sky light near the trail entrance", "Reveal the falls through branches on the path", "Catch drops on moss in backlight", "Keep the full plunge beside dark basalt", "Columbia Gorge"],
 [315, "Multnomah Falls", 45.57749, -122.11706, 11, "Water", 5, "Stand off the sightline with the falls behind", "Wait for a walker to cross the distant bridge", "Isolate mist drifting past the span", "Show both drops with the bridge between them", "Columbia Gorge"],
 [316, "Horsetail Falls trailhead", 45.59046, -122.06823, 11, "Water", 4, "Let the water sit beyond one shoulder", "Hold still as the spray moves sideways", "Zoom into the fan of water on dark rock", "From the viewing area leave space below the falls", "Columbia Gorge"],
 [317, "Hood River Depot", 45.70987, -121.51171, 3, "Transit", 3, "Give a travel update with the depot sign in view", "Walk a bag past the station façade", "Pick out the lettering under the eaves", "Layer the station against the sloping town", "Hood River"],
 [318, "Hood River Waterfront", 45.71524, -121.51788, 24, "Water", 4, "Face reflected light beside the river path", "Track a sail across the water if one appears", "Pick up the motion of wind in grass", "Leave open sky above the far bank for kites", "Hood River"],
 [319, "Panorama Point", 45.68734, -121.49972, 29, "Views", 5, "Place the mountain off your eyeline on a clear day", "Step out to reveal the valley floor", "Compress a row of trees against the foothills", "Use the orchard rows to lead toward Mount Hood", "Hood River Valley"],
 [320, "Timberline ski area", 45.33752, -121.71388, 14, "Views", 5, "Turn toward snow bounce with the slope behind", "Film a distant glide from a designated viewing area", "Catch sunlight grazing the snow texture", "Scale the mountain with one tiny skier", "Mount Hood"],
 [321, "Silver Point Overlook", 45.85558, -123.96266, 10, "Views", 5, "Keep sea stacks beside your profile", "Follow a wave diagonally into the beach", "Isolate a line of foam from the overlook", "Layer the near bluff over the long coast", "Cannon Beach"],
 [322, "Haystack Hill", 45.88303, -123.96101, 11, "Trail", 3, "Frame a quiet check-in between coastal trees", "Let a walker vanish behind a trunk", "Backlight a fern against a shadow", "Use the steep tree line to show the slope", "Cannon Beach"],
 [323, "Rockaway Beach station", 45.61277, -123.94421, 3, "Transit", 3, "Give an arrival update from the town side", "Follow a day bag toward the beach access", "Catch a windblown jacket beside the sign", "Pair the station with the town in a street wide", "Rockaway Beach"],
 [400, "War Eagles Air Museum", 31.87588, -106.70105, 34, "Culture", 3, "Stand clear of a wing tip for a scale comparison", "Reveal an aircraft from behind a display", "Isolate reflected hangar lights in a canopy", "Place two wings on different depth planes", "Santa Teresa NM"],
 [401, "Sunland Sports Complex", 31.83172, -106.61128, 47, "Fitness", 2, "Talk from the shaded sideline after a run", "Track a sprint parallel to the field", "Get a close shot of laces tightening", "Frame a runner small across the field markings", "Sunland Park NM"],
 [402, "La Union Maze", 31.92922, -106.63022, 13, "Trail", 3, "In season, use the rows as a backdrop", "Follow a turn between the stalks", "Find a dry leaf moving in backlight", "Angle across the rows with the sky on top", "La Union NM"],
 [403, "Socorro Mission", 31.65934, -106.30349, 35, "Design", 4, "Face the bright sky from the outer shade", "Cross beyond the entrance with space ahead", "Crop into the curve of the parapet", "Hold the white walls against deep blue sky", "Socorro TX"],
 [404, "San Elizario Chapel", 31.5849, -106.27285, 35, "Design", 4, "Give a quiet update from the plaza edge", "Let a walker cross the open foreground", "Find a narrow bell shadow on the façade", "Separate the towers from the overhanging branches", "San Elizario TX"],
 [405, "Los Portales Museum", 31.58521, -106.27352, 35, "Culture", 3, "Use a shaded opening as your frame", "Move past two posts to reveal the porch", "Pick out side light on adobe texture", "Shoot down the shaded arcade at an angle", "San Elizario TX"],
 [406, "Escamilla’s Fine Art Gallery", 31.5867, -106.27345, 28, "Art", 2, "React to one color outside the gallery", "Follow a turn into the arts district", "With permission isolate one painted detail", "Frame a row of gallery fronts from the sidewalk", "San Elizario TX"],
 [407, "Amador Villalobos Sports Complex", 31.50351, -106.15218, 47, "Fitness", 2, "Face open shade at the edge of the field", "Let a teammate run into negative space", "Hold a ball spinning to a stop", "Keep the sky clean behind the field lights", "Fabens TX"],
 [408, "Hueco Tanks", 31.91808, -106.04382, 1, "Trail", 5, "Frame your profile between two rock shapes", "Follow a turn on an approved path", "Pick out an unmarked pocket of stone in side light", "Stack rounded boulders against the distant desert", "East of El Paso TX"],
 [409, "Mesilla Plaza", 32.27429, -106.79541, 32, "Plaza", 4, "Record beneath a tree with the church off axis", "Reveal the plaza from behind a post", "Frame sun patches moving on the paving", "Use a canopy edge above the historic square", "Mesilla NM"],
 [410, "Basilica of San Albino", 32.27493, -106.79601, 35, "Design", 4, "Stand across the plaza with the towers clear", "Let a figure cross the far edge of the church", "Pick out the molding around a doorway", "Keep the camera level and leave sky above both towers", "Mesilla NM"],
 [411, "La Posta", 32.27417, -106.79473, 46, "Food", 2, "Give a first impression outside the adobe entry", "Follow a plate down to the table", "Catch a tortilla tearing open", "Use a doorway to frame the dining space", "Mesilla NM"],
 [412, "NMSU Center for the Arts", 32.28374, -106.75585, 34, "Design", 3, "Use the edge of the building to split light and shade", "Walk toward the entrance on a shallow diagonal", "Frame a strip of reflected sky in glass", "Offset the arts building with the campus walkway", "Las Cruces NM"],
 [413, "Farm & Ranch Heritage Museum", 32.29879, -106.71996, 13, "Culture", 3, "Talk with a fence fading into the background", "Pan along the fence to the open ground", "Isolate the silhouette of an old implement", "Leave room above the exhibits for the mountain line", "Las Cruces NM"],
 [414, "Las Cruces Railroad Museum", 32.30857, -106.78695, 3, "Transit", 3, "Use the depot roof as a line behind you", "Follow a walk beside the visitor entrance", "Hold on the station name in warm light", "Shoot along the depot from the public side", "Las Cruces NM"],
 [415, "Rio Grande Theatre", 32.31073, -106.77909, 12, "Culture", 3, "Catch the marquee glow on one cheek", "Let a friend cross the lit pavement", "Crop a single letter against the night", "Frame the theater in the storefront rhythm", "Las Cruces NM"],
 [416, "Branigan Cultural Center", 32.3131, -106.78005, 28, "Culture", 3, "Frame a short recap near the building corner", "Reveal the entry from behind a street tree", "Show the pattern in the trim", "Balance the art district frontage across the street", "Las Cruces NM"],
 [417, "Soledad Canyon", 32.30592, -106.58855, 1, "Trail", 5, "Give a trail intro with the canyon mouth in view", "Let one hiker enter the rocky gap", "Isolate a plant against a distant sunlit wall", "Frame the canyon with scrub on the lower third", "Organ Mountains NM"],
 [418, "Dripping Springs", 32.33415, -106.58846, 1, "Trail", 5, "Turn into open shade below the jagged peaks", "Follow a hiker past a near yucca", "Find the rim of light on a distant crag", "Give the mountain spires most of the frame", "Organ Mountains NM"],
 [419, "Branson Overlook", 32.36419, -106.88024, 31, "Views", 4, "Keep the valley below your shoulder line", "Let the view open as a walker leaves frame", "Compress a sunlit ridge against distant haze", "Use the near slope to frame the valley floor", "West of Las Cruces NM"],
 [420, "Interdune Boardwalk", 32.79534, -106.23882, 13, "Trail", 5, "Keep your eyes shaded under the shelter", "Follow a walk along the boards into the dunes", "Catch wind lines in the sand from the walkway", "Set the path at an angle against clean white dunes", "White Sands NM"],
 [421, "Playa Trail", 32.79702, -106.2118, 13, "Trail", 4, "Keep the pale horizon below your chin", "Show footsteps moving down the marked trail", "Look for a change of texture at ground level", "Give the broad flat basin a thin strip of sky", "White Sands NM"],
 [422, "Toy Train Depot", 32.91412, -105.96101, 3, "Culture", 2, "Give a short stopover update by the depot", "Reveal the train display from the side", "Isolate one wheel against the rail", "Use the old depot as the anchor for a park wide", "Alamogordo NM"],
 [423, "Sacramento Mountains Museum", 32.95809, -105.73598, 11, "Culture", 3, "Use pine shade for a mountain town intro", "Walk past a cabin on the visitor path", "Pick out side light on a log joint", "Layer the old buildings against tall pines", "Cloudcroft NM"],
]
// Rate the setting in a wide frame, independently of traffic or useful inserts.
// 1 routine, 2 local detail, 3 distinctive setting, 4 standout view or
// architecture, 5 destination landscape or landmark. Category guesses cap at 3.
const scores={1:5,16:5,24:4,25:4,26:3,27:4,28:3,29:5,30:3,31:5,32:3,33:3,34:4,35:4,36:3,37:2}
const byType={Views:3,Water:3,Art:2,Design:2,Parks:2,Culture:2,Coffee:1,Fitness:1,Food:1,Transit:1,Shopping:1,Trail:3}
export function scenery(id,category){
 return scores[id]??byType[category]??1
}
export function hearts(n){
 return '♥'.repeat(n)+'♡'.repeat(5-n)
}
export const extraStops={}
for(const [id,name,lat,lng,reference,category,score,...tasks] of locations){
 const city=id<200?'Portland':id<300?'El Paso':id<400?'Portland trips':'El Paso trips'
 const area=tasks.length===5?tasks.pop():null
 extraStops[id]={name,lat,lng,city,area,reference,category}
 scores[id]=score
 prompts[id]=tasks
}

// Only retain locations with an active checklist, alongside the user's marks.
export function activeShoots(){
 try{
  const entries=JSON.parse(localStorage.getItem('cg-shoots')||'[]')
  return entries.filter(p=>p.name&&Number.isFinite(p.lat)&&Number.isFinite(p.lng))
 }catch{return []}
}
export function rememberShoot(place,done){
 if(!place?.key || !place.category)return
 const rows=activeShoots().filter(s=>s.key!==place.key)
 const {key,name,lat,lng,category,kind}=place
 const count=mission({key,category,kind},done).count
 if(count>0&&count<4)rows.unshift({key,name,lat,lng,category,kind})
 try{localStorage.setItem('cg-shoots',JSON.stringify(rows))}catch{}
}
