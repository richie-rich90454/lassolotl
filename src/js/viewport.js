let W=1080,H=690,unit=1,px=1,clock=0,now=0,dt=0;
let state='loading',popup='',game=null,sceneTime=0,last=0,frameAcc=0,trail=[],drawId=null,keyboard=null,keys=new Set(),repeatDelay=0;
let homeLayout={},mx=0,my=0,hasPointer=false,tip='',tipTime=0,tutorialAt=0,flash=0,shake=0,banked=0,runDay=0,highAtStart=0,starsAtStart=0;
let world=[],sparks=[],texts=[],waves=[],ghosts=[],fly=[],fish=[],introMotion=0,starGlow,blueGlow,redGlow,water=null,homeBump=0;
const rr=seedstream(4252);
for(let i=0;i<74;i++)world.push({x:rr(),y:rr(),size:1+rr()**3*10,v:.016+.047*rr(),ph:rr()*PI2});
for(let i=0;i<3;i++)fish.push({x:rr(),y:.22+rr()*.49,size:rr()*1.3+.55,v:.013+rr()*.017,dir:i%2?-1:1});
function glow(rgb){
  let c=buf(136,136),g=c.getContext('2d'),f=g.createRadialGradient(68,68,4,68,68,68);
  for(let [s,a] of [[0,.9],[.32,.47],[.66,.12],[1,0]])f.addColorStop(s,'rgba('+rgb+','+a+')');
  g.fillStyle=f;g.fillRect(0,0,136,136);return c;
}
starGlow=glow('255,200,33');blueGlow=glow('65,247,255');redGlow=glow('255,75,102');
function resize(){
  const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);
  if(w<10||h<10)return;
  unit=Math.min(w,h)/700;unit=Math.max(unit,Math.max(w,h)/1700);
  W=w/unit;H=h/unit;px=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3900000/(w*h)));
  canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  if(game){game.moveBoard(W,H);keyboard=null;cancelDraw()}
  const tall=W<H,ratio=W/H;
  let x=tall?W*.5:W*.313,y=tall?H*.236:H*.338;
  let logoWidth=tall?Math.min(W*.864,H*.474):Math.min(W*.512,H*.94);
  let a=tall?W*.526:W*.749,b=tall?H*.476:H*.498;
  let pw=tall?Math.min(W*.655,H*.37):Math.min(W*.433,H*.83);
  let menuY=tall?.753:.651;
  if(tall&&ratio>.77){y=H*.226;logoWidth=H*.43;pw=H*.345;b=H*.45;menuY=.724}
  if(!tall&&ratio<1.23){logoWidth=W*.54;x=W*.327;pw=W*.426;a=W*.765}
  homeLayout={x,y,logoWidth,a,b,pw,tall};
  root.style.setProperty('--mx',x/W*100+'%');root.style.setProperty('--my',menuY*100+'%');
  if(!art.lagoon)return;
  water=buf(canvas.width,canvas.height);const bg=water.getContext('2d');bg.imageSmoothingQuality='high';
  const src=art.lagoon,fr=src.width/src.height;
  const bw=Math.max(w,Math.min(h*fr,w*1.48)),bh=Math.max(h,Math.min(w/fr,h*1.23));
  bg.drawImage(src,(w-bw)*px/2,(h-bh)*px/2,bw*px,bh*px);
  const v=bg.createRadialGradient(water.width/2,water.height*.36,water.height*.16,water.width/2,water.height*.39,Math.hypot(water.width,water.height)*.57);
  v.addColorStop(0,'#001c5a00');v.addColorStop(.65,'#0014420b');v.addColorStop(1,'#00184166');bg.fillStyle=v;bg.fillRect(0,0,water.width,water.height);
}
function updateRecord(){$('Record').textContent=fmt(stats.high)}

