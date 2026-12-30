/** Printed tournament courts. Lines, ink, and inlaid rulers share the board's
 * tile pitch, so a half court or a bank line stays useful while aiming. */
const CLUBS = [
  { ink:'#195d50', gold:'#ffe995', paper:'#fcffe1', trim:0x35867a, ribbon:0xffb745 },
  { ink:'#893a32', gold:'#ffe98f', paper:'#fff6d8', trim:0x268e98, ribbon:0xffbe4d },
  { ink:'#2e5b92', gold:'#fff2b6', paper:'#ffffff', trim:0x367dbd, ribbon:0x6ae1fc },
  { ink:'#371c46', gold:'#ffbd53', paper:'#ffd89d', trim:0x754995, ribbon:0xff8353 },
];

export function blockTrim(world) { return CLUBS[world]; }

export function printCourt(g,w,h,session) {
  const { ink, gold, paper } = CLUBS[session.L.world];
  const tau = 2*Math.PI;
  const ring = (radius,c,k) => {
    g.beginPath(); g.strokeStyle=c; g.lineWidth=k;
    g.arc(0,0,radius,0,tau); g.stroke();
  };
  const path = (pts,c,k=0) => {
    g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    if(k){g.lineWidth=k;g.strokeStyle=c;g.stroke();}
    else{g.closePath();g.fillStyle=c;g.fill();}
  };
  g.save();
  // Two-colour border, centre marks, inlaid distances and raised corner fans.
  const wash=g.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,ink+'5e');wash.addColorStop(.4,ink+'00');
  wash.addColorStop(.65,ink+'00');wash.addColorStop(1,ink+'4f');
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  g.lineCap='round';g.lineJoin='round';
  for(const [d,c,k] of [[11,ink+'8c',22],[21,gold+'c5',3],[27,paper+'84',1.8]]) {
    g.strokeStyle=c; g.lineWidth=k; g.strokeRect(d,d,w-2*d,h-2*d);
  }
  g.translate(w/2,h/2);
  for(let turn=0;turn<4;turn++) {
    g.save();g.rotate(turn*Math.PI/2);
    const long=(turn&1?h:w)/2, side=(turn&1?w:h)/2;
    g.translate(0,-side);
    path([-long+23,23,-long+105,23,-long+88,39,-long+49,39,-long+39,49,-long+39,88,-long+23,105],ink+'99');
    path([-long+82,30,-long+35,30,-long+30,35,-long+30,82],gold+'ce',3);
    for(let i=-long+48;i<long;i+=24) {
      const d=i%96===0?13:i%48===0?9:5;
      path([i,4,i,4+d],paper+'cf',i%48===0?2.8:1.55);
    }
    for(const i of [-1,1]) {
      path([i*45,42,i*80,42,i*91,32,i*56,32],paper+'70');
      path([i*96,42,i*123,42,i*134,32,i*107,32],paper+'55');
    }
    path([0,24,17,40,0,56,-17,40],ink+'8c');
    path([0,29,11,40,0,51,-11,40],gold+'bf');
    g.restore();
  }
  g.setLineDash([6,9]);
  path([-w/2+68,0,w/2-68,0],paper+'57',2.2); g.setLineDash([]);
  // The regional badge is screen-printed into the grain, never a pickup.
  ring(117,paper+'75',2);
  ring(108,ink+'40',10);
  ring(98,paper+'6a',2);
  ring(90,ink+'4d',2);
  for(let i=0;i<36;i++) {
    g.rotate(tau/36);
    path([0,104,0,112],i%3?paper+'96':gold+'b8',i%3?1.7:4);
  }
  g.globalAlpha=.4;
  const shield=[0,-74,59,-53,51,19,32,49,0,73,-32,49,-51,19,-59,-53,0,-74];
  path(shield,ink); path(shield,paper,4);
  g.scale(.86,.86);path(shield,gold,2.4);g.scale(1/.86,1/.86);
  if(session.cup){
    // Curved bank shot with a bright impact star.
    path([-30,18,24,-33,34,-23,-10,20,20,20,20,34,-28,34],gold);
    path([-24,-41,-20,-29,-7,-24,-20,-20,-24,-7,-28,-20,-41,-24,-28,-29],paper);
  } else {
    path([-3,43,-3,-35,0,-48,3,-35,3,43],gold);
    for(const sign of [-1,1]) for(let y=-20;y<=30;y+=16) {
      const r=sign*(34-(y+20)*.17);
      path([0,y,r*.54,y-17,r,y-18,r*.55,y-5,0,y+6],paper);
    }
  }
  g.restore();
}

/** Blur a single silhouette of the stationary walls, once. A moving gate
 * and a toppled crate never leave a shadow printed into the wood. */
export function printRailShadow(g, cols, rows, px, wall) {
  const mask=document.createElement('canvas');
  mask.width=g.canvas.width+2*px;mask.height=g.canvas.height+2*px;
  const c=mask.getContext('2d');
  c.fillStyle='#24162c';c.translate(px,px);
  for(let y=-1;y<=rows;y++)for(let x=-1;x<=cols;x++){
    if(wall(x,y))c.fillRect(x*px-3,y*px-3,px+6,px+6);
  }
  g.save();
  g.globalAlpha=.39;g.filter='blur(7px)';g.drawImage(mask,4-px,4-px);
  g.restore();
}
