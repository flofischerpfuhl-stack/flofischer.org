/**
 * Sunball. x is across the pitch, y is along it. Mint always attacks -y.
 * The view turns a quarter turn on wide screens. Rotating a phone cannot
 * move a single post, change possession or swap the teams.
 */
export const SIDE=6.4, END=9.4, BALL=.38, PLAYER=.52;
const COURTS=[];
const stone=(x,y,r=.82)=>({kind:'post',x,y,r});
const paddle=(x,y,dx,dy,rate=1,phase=0)=>({kind:'post',x,y,r:.77,dx,dy,rate,phase});
const portals=(x,y,u=-x,v=-y)=>[{kind:'portal',x,y,r:.87},{kind:'portal',x:u,y:v,r:.87}];
const sun=(x,y)=>({kind:'sun',x,y,r:.88});
const wind=(x,y,dx,dy,r=1.69)=>({kind:'wind',x,y,dx,dy,r});
const patch=(x,y,r=1.8)=>({kind:'ice',x,y,r});
const net=(width,travel=0,rate=.75)=>({kind:'goal',width,travel,rate});
const bell=(x,y,phase=0)=>({kind:'bell',x,y,r:2.06,phase});
const posts=(x,y,r)=>[stone(x,y,r),stone(-x,-y,r)];
const sides=(x,y,r)=>[stone(x,y,r),stone(-x,y,r)];
const roster={
  lesson:[[],[]], keeper:[[],['keeper']], duel:[[],['striker']],
  break:[['wing'],['striker']], pairs:[['wing'],['striker','wing']],
  defence:[['keeper'],['striker','wing']], attack:[['wing'],['striker','keeper']],
  final:[['wing','keeper'],['striker','wing','keeper']],
};
const species=['zorbling','zipper','klonkbot','shield','spitter','blorb'];
function match(name,formation,first,par,hint,...parts) {
  const i=COURTS.length,world=Math.floor(i/11),boss=i%11===10;
  const players=[],mix={};
  for(let side=0;side<2;side++)for(const role of roster[formation][side]) {
    const kind=(world+players.length*5+(i%3))%species.length;
    mix[species[kind]]=1;
    players.push({team:side?-1:1,role,kind});
  }
  const pitch=parts.flat();
  COURTS.push({ name, world, boss, seed:3873+7423*i, goal:'sunball',arena:17,swarm:[0,0],mix,
    time:Math.max(40,par+22),par,hint,players,first,formation,
    net:pitch.find(p=>p.kind==='goal')||net(5.45),
    obstacles:pitch.filter(p=>p.kind!=='goal'),
  });
}

// Spring tournament. Take possession, aim, tackle, then try a wall pass.
match('Sunrise kick','lesson',1,21,'Run to the ball. Tap Shoot to score in the orange goal.',net(7.6));
match('Pick a corner','keeper',1,22,'Hold Shoot, aim for a corner, then release. A full charge unlocks your nature shot.',net(6.7));
match('On the break','duel',1,26,'Dash into the carrier to steal. A quick tap shoots towards the open side.');
match('Buttercup bank','duel',2,34,'The cushions bounce the ball. Hold Shoot to see the rebound.',posts(2.6,.4));
match('Two little wings','break',2,32,'Pass to your wing. Press Pass again to call for a return.',net(6),sun(3,2));
match('Keeper’s croft','attack',2,38,'A clean pass makes the next strike stronger. Run around the island.',stone(0,-4,.94),net(6.6));
match('Windfall lane','pairs',2,40,'Run over a sun with the ball to charge your next shot.',sun(-3.7,-.7),sun(3.7,.7),posts(1.7,-3.3,.73));
match('Foxglove bend','attack',2,40,'A double bank can open a lane behind the keeper.',posts(2.7,-2.5),posts(-3.4,-5.7,.64));
match('Between the bells','defence',2,43,'Your keeper guards the mint net. Get free and call for the ball.',sides(2.2,-4.2),sun(0,-4.2));
match('The triskelion','pairs',3,53,'The middle is faster. The two outside lanes leave more space.',posts(3.8,0),stone(0,-3.8),stone(0,3.8),sun(0,0));
match('Laurel final','final',3,55,'Three a side. Draw the keeper out, then switch wings.',posts(2.2,-3.8),sun(-4,.2),sun(4,-.2),net(5.15));

// Windy terraces. Crosswinds, moving goal mouths and two-way ball tunnels.
match('Sirocco','duel',2,35,'Wind bends a loose ball. Carry it across the arrows or use the drift.',wind(0,-3.6,1,0),wind(0,3.6,-1,0));
match('Meridian','keeper',2,33,'Lead a moving goal. A full shot arrives faster.',net(4.5,2.4,.89),stone(0,-3.7,.91));
match('Tailwind','pairs',2,41,'Shoot down the arrow lane for a burst of speed.',wind(-3.2,0,0,-1,2),wind(3.2,0,0,1,2),posts(1.91,-4.6));
match('Violet well','attack',2,45,'The ball keeps its direction through the two purple wells.',portals(-2.8,2.4),sun(2.8,-5.9),stone(0,-3.1));
match('Sailmakers','defence',2,42,'The post slides across the pitch. Aim behind it.',paddle(0,-3.6,3.6,0,1.3),wind(0,3,1,0),net(5.9));
match('Date grove','attack',3,56,'Find the two open channels. Look for an angled return pass.',posts(3.6,-4.7),posts(1.8,1.2),sun(-4,1.8),net(5.65,1.36));
match('Twin eddies','pairs',2,42,'Bend a shot out of the tube or carry it wide of the current.',portals(3.7,3.8),wind(-3,-6,1,0),wind(3,6,-1,0),net(5,1.82));
match('A moving wall','duel',2,44,'The post can knock a runner aside too. Time the inside lane.',paddle(0,-3,3.7,0,1.64),paddle(0,3,-3.7,0,1.64),net(4.8,1.4));
match('Oasis triangle','final',3,56,'Call across the diagonal for a quick shot off the far wall.',stone(0,-3),sides(3.4,1.8),portals(4.7,-2,-4.6,4.2),sun(0,3.9));
match('Sidewinder','pairs',3,54,'A bank near the middle can miss the worst crosswind.',wind(0,0,1,0,2.55),net(4.6,2.9,1.25),posts(3.4,-4.8),sun(-4,.9));
match('Monsoon final','final',3,60,'Charge on the windward side. The two striped posts slide apart.',net(4.94,1.8),paddle(-2.1,0,0,3.6),paddle(2.1,0,0,-3.6),wind(0,-5,-1,0),wind(0,5,1,0),sun(-4.4,0));

// The frozen circuit. Ice conserves speed and makes sharp turns harder.
match('First frost','duel',2,37,'Slide over the ice. Dash to change direction without braking.',patch(0,0,2.9),sun(-3.6,0));
match('Ice pick','attack',2,40,'Shoot just before your slide ends to catch the keeper turning.',sides(2.7,-3.2),patch(0,-4.2,2.2),patch(0,3),net(5.25,1.75));
match('Split lake','pairs',3,55,'Your wing stays outside. Use a pass to cross the slippery centre.',patch(-2,-.8,2),patch(2,.8,2),posts(-3.5,-4.4));
match('Tidal pass','duel',2,43,'Take the dry strip on the right, or use the ice for a run-up.',patch(-2,.4,2.65),paddle(2.6,0,0,2.9,1.52),wind(0,-4.8,-1,0),net(4.6,1.4));
match('Sleigh ride','defence',2,45,'An icy run can go past the keeper. Call from clear ground.',patch(0,0,2.04),patch(-3,4),wind(-2,-4,1,-1),stone(2.5,-4),net(4.9,2.5,1.15));
match('Snow tunnel','pairs',2,44,'The violet wells only carry the ball. Send a lead pass through.',portals(-3.8,3.9),patch(0,-4.5,2.1),sun(3.7,2.6),sides(2.6,-.5));
match('Pendulum','attack',3,60,'Shoot when the post and the keeper move in opposite directions.',paddle(0,-5,4.3,0,1.45),net(4.7,1.8,.93),patch(0,1.5,2.67),sun(-3.9,-1));
match('Snowmelt','final',3,61,'Pass into the moving goal lane. Use ice to gain separation.',patch(-3.7,1.7),patch(3.7,-1.7),net(5.2,2.35,.96),posts(-2,-3.7),sun(0,-2));
match('Skater’s eight','pairs',3,55,'Weave between the lakes. A straight charge can beat a closing post.',patch(0,-3.7,2.23),patch(0,3.7,2.23),paddle(-3.4,0,0,4),paddle(3.4,0,0,-4),net(4.5));
match('Northbound','defence',3,62,'Line up the tunnel with the wind lane when the net swings left.',portals(3.4,3.8,-2,-1.6),wind(-2,-4,0,-1),patch(1,-5),stone(3.9,-.9),net(4.5,2.63,1.22));
match('Solstice final','final',3,63,'The wind blows across both ice sheets. Turn the defence with a pass.',patch(2.8,-3.6),patch(-2.8,3.6),paddle(0,-.8,3.28,0),wind(0,-5,-1,0),wind(0,5,1,0),net(4.67,1.65,1.3),sun(-4.2,-2.9));

// Foundry. Telegraphing bells send a physical pulse through players and ball.
match('Hammer blow','duel',2,41,'A bright ring is about to throw everyone out. Dash through the pulse.',bell(-1.3,-1.6),sun(2.5,1.7),net(4.5,1.85));
match('Forge gate','attack',2,44,'Pass as the two rings strike. A loose ball rides the shockwave.',bell(-2.6,-3.7),bell(2.6,-3.7,1.9),stone(0,1.7),net(4.7,1.27));
match('Firebrand','pairs',3,54,'Carry a sun across the pitch. Protect it from the pulses.',bell(0,0),sun(-3.5,0),sun(3.5,0),posts(2.5,-4.9),net(5.2,2.4,1.1));
match('Long pass','defence',2,45,'Lead the moving goal with a long pass through the purple wells.',portals(-3.8,4.3),wind(3.6,-6.5,-1,0,1.47),bell(0,0),net(3.95,2.4,.97));
match('Kiln crossing','pairs',3,56,'Strike across the moving posts or bank around the outside.',paddle(0,-2.6,3.3,0,1.41),paddle(0,2.6,-3.3,0,1.41),bell(-4,0,2),bell(4,0),net(4.7,2));
match('Avalanche','duel',2,43,'The centre rings can launch a runner onto the ice. Save a dash.',patch(-3,4),patch(3,-4),bell(0,-1.8),bell(0,1.8,1.9),net(4.25,2.81,1.24));
match('Lantern exchange','final',3,61,'Play in triangles. Use the pulse at the far post to dislodge a defender.',bell(-2,-5),bell(2,5,2),wind(0,0,1,0),portals(4.2,2.3),net(5,1.87));
match('Rising steam','pairs',3,58,'Use the banks to slip behind the sliding wall of defenders.',posts(1.8,-3.3),paddle(0,0,4.5,0,1.8,1.57),bell(4,-4.1),bell(-4,4.1,1.95),net(4.61,1.9));
match('Flashpoint','attack',3,62,'A moving keeper, changing wind and a sliding post. Carry through the gap.',net(4.45,2.42,1.38),wind(0,-3.8,-1,0),wind(0,3.8,1,0),paddle(-2.6,0,0,4.2),bell(2.5,-1),sun(4,2.8));
match('Last relay','final',3,64,'Move the keeper before shooting. The outside lane holds the sun.',net(4.4,1.5,1.23),portals(3,2,-3,-2),bell(-3,3),bell(3,-3,2),stone(0,-4.7),sun(-5,0));
match('Eclipse final','final',4,84,'The posts sweep both halves. Time the crossing and find your wing beyond the pulse.',net(4.7,2.42,1.2),paddle(0,-4.2,3.8,0,1.24),paddle(0,4.2,-3.8,0,1.24),bell(0,0),sun(-4.5,0),sun(4.5,0),wind(-2.6,-1.9,0,-1),wind(2.6,1.9,0,1));

export const SUNBALL_COURTS=Object.freeze(COURTS);
