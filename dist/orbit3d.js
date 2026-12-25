/* Orthographic orbit camera, world-space meshes and a depth-buffered renderer.
   No external dependencies. */
const rad = d => d * Math.PI / 180;
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const centroid=pts=>pts[0].map((_,i)=>pts.reduce((s,p)=>s+p[i],0)/pts.length);
const mid=(a,b)=>centroid([a,b]);
const round=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:1});
const ORANGE='#ffb96a', CYAN='#7bd8e9', BLUE='#6fb5ff', GREEN='#80d1ac', EDGE='#dbbe99';
const palette=['#a88559','#b9986e','#cba676','#b79b66','#a68d62','#b8a17a'];

export function cameraBasis(azimuth,elevation){
  const a=rad(azimuth), e=rad(elevation), ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
  return {right:[ca,-sa,0],up:[se*sa,se*ca,ce],depth:[-ce*sa,-ce*ca,se]};
}
export function projectPoint(p,center,basis,scale,width,height){
  const q=sub(p,center);
  return [width/2+dot(q,basis.right)*scale,height/2-dot(q,basis.up)*scale,dot(q,basis.depth)];
}
const cr2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const area2=poly=>poly.reduce((s,p,i)=>s+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0);
export function triangulate(poly){
  const winding=area2(poly)>=0?1:-1,idx=poly.map((_,i)=>i),out=[];
  // Strip collinear vertices before ear clipping, retaining original indices.
  let changed=true;
  while(changed&&idx.length>3){changed=false;for(let i=0;i<idx.length;i++){const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];if(Math.abs(cr2(poly[a],poly[b],poly[c]))<1e-7){idx.splice(i,1);changed=true;break;}}}
  let guard=0;
  while(idx.length>3&&guard++<poly.length*poly.length){let found=false;
    for(let i=0;i<idx.length;i++){
      const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];
      if(winding*cr2(poly[a],poly[b],poly[c])<=1e-8)continue;
      const contains=idx.some(j=>j!==a&&j!==b&&j!==c&&winding*cr2(poly[a],poly[b],poly[j])>=-1e-8&&winding*cr2(poly[b],poly[c],poly[j])>=-1e-8&&winding*cr2(poly[c],poly[a],poly[j])>=-1e-8);
      if(!contains){out.push([a,b,c]);idx.splice(i,1);found=true;break;}
    }
    if(!found)throw Error('Cannot triangulate polygon');
  }
  if(idx.length===3)out.push([...idx]);return out;
}
function scene(){return {faces:[],lines:[],guides:[],labels:[]}}
function face(s,points,color,edge=EDGE,indices=null,shade=1){
  s.faces.push({points,color,edge,indices:indices||Array.from({length:points.length-2},(_,i)=>[0,i+1,i+2]),shade});
  if(edge)for(let i=0;i<points.length;i++)s.lines.push({a:points[i],b:points[(i+1)%points.length],color:edge});
}
function prism(s,poly,z0,z1,color,edge,highlight){
  const top=poly.map(p=>[...p,z1]),bottom=poly.map(p=>[...p,z0]),tri=triangulate(poly);
  face(s,top,color,highlight||edge,tri,1);
  face(s,bottom,color,edge,tri,.58);
  for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,angle=Math.atan2(poly[j][1]-poly[i][1],poly[j][0]-poly[i][0]),shade=.66+.15*(Math.sin(angle+.65)+1)/2;face(s,[bottom[i],bottom[j],top[j],top[i]],color,edge,null,shade);}
  if(highlight)for(let i=0;i<top.length;i++)s.lines.push({a:top[i],b:top[(i+1)%top.length],color:highlight});
}
export function roofScene(a,b,h){
  const s=scene(),O=[0,0,0],X=[a,0,0],Y=[0,b,0],P=[a,b,0],T=[a,b,h];
  face(s,[O,X,T],'#427b8e','#8fc6d5',null,1);
  face(s,[O,T,Y],'#a37d54','#d9b98d',null,1);
  s.lines.push({a:O,b:T,color:ORANGE});
  s.guides.push({a:O,b:P,color:CYAN,dash:true},{a:P,b:T,color:BLUE,dash:true},{a:O,b:X,color:GREEN},{a:O,b:Y,color:BLUE},{a:X,b:P,color:'#6b8497',dash:true},{a:Y,b:P,color:'#6b8497',dash:true});
  s.guides.push({a:O,b:T,color:ORANGE,width:2.6});
  s.labels.push({p:mid(O,T),segment:[O,T],text:'隅木実長 '+round(Math.hypot(a,b,h))+' mm',color:ORANGE,dy:-12},{p:mid(P,T),segment:[P,T],text:'高さ '+round(h)+' mm',color:BLUE,dy:16},{p:mid(O,X),segment:[O,X],text:round(a)+' mm',color:GREEN,dy:18},{p:mid(O,Y),segment:[O,Y],text:round(b)+' mm',color:BLUE,dy:18});
  return s;
}
export function stairScene(boards,mirror,selected,post){
  const s=scene();
  boards.forEach((b,i)=>{
    const z=i*180,poly=b.poly.map(p=>[(mirror?-1:1)*p[0],p[1]]);
    prism(s,poly,z-30,z,palette[i%palette.length],EDGE,i===selected?CYAN:null);
    for(const e of b.edges.filter(e=>e.label==='段鼻'))s.lines.push({a:[(mirror?-1:1)*e.p[0],e.p[1],z],b:[(mirror?-1:1)*e.q[0],e.q[1],z],color:ORANGE});
    s.labels.push({p:[...centroid(poly),z],text:(i+1)+'段目',color:i===selected?CYAN:'#fff1da',dy:-6,topOnly:true});
  });
  if(post>0){const x=mirror?-post:0;prism(s,[[x,0],[x+post,0],[x+post,post],[x,post]],-30,(boards.length-1)*180+110,'#697f8e','#9cb2c0',null)}
  return s;
}
export function joinScene(stock,tenon,length){
  const s=scene(),m=(stock-tenon)/2;
  prism(s,[[0,0],[stock,0],[stock,stock],[0,stock]],0,stock,'#bd9867',EDGE,null);
  prism(s,[[stock,m],[stock+length,m],[stock+length,m+tenon],[stock,m+tenon]],m,m+tenon,'#d8ae79',EDGE,CYAN);
  s.labels.push({p:[stock+length/2,m+tenon/2,m+tenon],text:'ほぞ '+round(length)+' mm',color:ORANGE,dy:-13,topOnly:true});
  return s;
}
export function sceneBounds(s){
  const pts=[...s.faces.flatMap(f=>f.points),...s.lines.flatMap(l=>[l.a,l.b]),...s.guides.flatMap(l=>[l.a,l.b])];
  const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])));
  const center=mid(lo,hi);return {center,radius:Math.max(1,...pts.map(p=>Math.hypot(...sub(p,center))))};
}
function rgba(hex,shade=1){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255*shade)}
function glRenderer(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});
  if(!gl)return null;
  const make=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  const prog=gl.createProgram();gl.attachShader(prog,make(gl.VERTEX_SHADER,'attribute vec3 a_position; attribute vec3 a_color; varying vec3 v_color; void main(){ gl_Position=vec4(a_position,1.0); v_color=a_color; }'));gl.attachShader(prog,make(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 v_color; void main(){ gl_FragColor=vec4(v_color,1.0); }'));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  const pos=gl.getAttribLocation(prog,'a_position'),col=gl.getAttribLocation(prog,'a_color'),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  function render(s,p,w,h,radius){
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cv=(q,c,bias=0)=>{const v=p(q);return [2*v[0]/w-1,1-2*v[1]/h,-v[2]/(radius*1.1)-bias,...c]};
    const triangles=[];
    for(const f of s.faces){const c=rgba(f.color,f.shade);for(const tri of f.indices)for(const i of tri)triangles.push(...cv(f.points[i],c))}
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(triangles),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,triangles.length/6);
    const edges=[];for(const l of s.lines){const c=rgba(l.color);edges.push(...cv(l.a,c,.0015),...cv(l.b,c,.0015))}
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(edges),gl.DYNAMIC_DRAW);gl.drawArrays(gl.LINES,0,edges.length/6);
  }
  return render;
}
function canvasRenderer(canvas){
  const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
  return (s,p,w,h)=>{
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
    const faces=s.faces.map(f=>({f,q:f.points.map(p)})).sort((a,b)=>centroid(a.q)[2]-centroid(b.q)[2]);
    for(const {f,q} of faces){ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);for(const x of q.slice(1))ctx.lineTo(x[0],x[1]);ctx.closePath();ctx.fillStyle='rgb('+rgba(f.color,f.shade).map(v=>Math.round(v*255)).join(',')+')';ctx.fill();ctx.strokeStyle=f.edge||EDGE;ctx.lineWidth=f.edge===CYAN?2:1;ctx.stroke()}
  }
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const textSVG=(p,t,c,dy=0,size=13)=>'<text x="'+p[0]+'" y="'+(p[1]+dy)+'" style="fill:'+c+';font-size:'+size+'px" text-anchor="middle">'+esc(t)+'</text>';
const lineSVG=(a,b,c,w=1.5,dash=false)=>'<path d="M'+a[0]+' '+a[1]+' L'+b[0]+' '+b[1]+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" '+(dash?'stroke-dasharray="5 5"':'')+'/>';
export class OrbitViewer{
  constructor(host){
    this.host=host;this.homeAz=37;this.az=this.homeAz;this.el=32;this.zoom=1;this.pointers=new Map();this.model=null;
    const root=document.createElement('div');root.className='orbit-view';
    root.innerHTML='<div class="orbit-surface" tabindex="0" role="region" aria-label="回転できる3D図。ドラッグまたは矢印キーで回転、プラスとマイナスで拡大縮小。"><canvas aria-hidden="true"></canvas><svg class="orbit-overlay" aria-hidden="true"></svg></div><div class="orbit-toolbar"><div class="orbit-presets" role="group" aria-label="表示方向"><button data-camera="iso">斜め</button><button data-camera="top">真上</button><button data-camera="front">正面</button></div><div class="orbit-tools" role="group" aria-label="表示倍率"><button data-camera="out" aria-label="縮小">−</button><span class="zoom-value">100%</span><button data-camera="in" aria-label="拡大">＋</button><button data-camera="reset" aria-label="3D視点をリセット">↺</button></div></div><div class="orbit-status"><span class="orbit-angles"></span><span class="orbit-hint">ドラッグで回転 · ホイール / ピンチで拡大</span></div>';
    this.root=root;this.surface=root.querySelector('.orbit-surface');this.canvas=root.querySelector('canvas');this.overlay=root.querySelector('svg');this.zoomValue=root.querySelector('.zoom-value');this.angles=root.querySelector('.orbit-angles');
    try{this.renderer=glRenderer(this.canvas)}catch{const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');this.canvas.replaceWith(cv);this.canvas=cv;this.renderer=null}
    if(!this.renderer)this.renderer=canvasRenderer(this.canvas);
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');this.canvas.replaceWith(cv);this.canvas=cv;this.renderer=canvasRenderer(cv);this.draw()});
    root.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>this.action(b.dataset.camera)));
    const p=this.surface;
    p.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();p.focus({preventScroll:true});p.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);p.classList.add('dragging')});
    p.addEventListener('pointermove',e=>{if(!this.pointers.has(e.pointerId))return;const old=[...this.pointers.values()],prev=this.pointers.get(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);const next=[...this.pointers.values()];if(next.length>=2){const d=(a)=>Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(d(old)>4)this.zoom=clamp(this.zoom*d(next)/d(old),.5,3)}else{this.az=(this.az+(e.clientX-prev[0])*.55+360)%360;this.el=clamp(this.el+(e.clientY-prev[1])*.45,-90,90)}this.draw()});
    const end=e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size)p.classList.remove('dragging')};
    p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);p.addEventListener('lostpointercapture',end);
    p.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.0015),.5,3);this.draw()},{passive:false});
    p.addEventListener('keydown',e=>{const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(k))return;e.preventDefault();if(k==='ArrowLeft')this.az=(this.az-10+360)%360;if(k==='ArrowRight')this.az=(this.az+10)%360;if(k==='ArrowUp')this.el=clamp(this.el+10,-90,90);if(k==='ArrowDown')this.el=clamp(this.el-10,-90,90);if(k==='+'||k==='=')this.zoom=clamp(this.zoom*1.2,.5,3);if(k==='-')this.zoom=clamp(this.zoom/1.2,.5,3);if(k==='Home')this.reset();this.draw()});
    this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(p);
  }
  setHome(az){this.homeAz=az;this.reset()}
  reset(){this.az=this.homeAz;this.el=32;this.zoom=1;this.draw()}
  action(a){if(a==='iso'){this.az=this.homeAz;this.el=32}if(a==='top'){this.az=0;this.el=90}if(a==='front'){this.az=0;this.el=0}if(a==='in')this.zoom=clamp(this.zoom*1.2,.5,3);if(a==='out')this.zoom=clamp(this.zoom/1.2,.5,3);if(a==='reset'){this.reset();return}this.draw()}
  show(model,name){this.model=model;this.bounds=sceneBounds(model);this.surface.setAttribute('aria-label',name+'の3D図。ドラッグまたは矢印キーで回転、プラスとマイナスで拡大縮小。');if(this.root.parentNode!==this.host)this.host.replaceChildren(this.root);this.draw()}
  draw(){if(!this.model||!this.root.isConnected)return;const w=this.surface.clientWidth,h=this.surface.clientHeight;if(w<1||h<1)return;const dpr=Math.min(2,window.devicePixelRatio||1);if(this.canvas.width!==Math.round(w*dpr)||this.canvas.height!==Math.round(h*dpr)){this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr)}
    const {center,radius}=this.bounds,basis=cameraBasis(this.az,this.el),scale=Math.min(w*.9,h*.98)/(2*radius)*this.zoom,p=q=>projectPoint(q,center,basis,scale,w,h);
    this.renderer(this.model,p,w,h,radius);this.overlay.setAttribute('viewBox','0 0 '+w+' '+h);
    let markup='';
    for(const g of this.model.guides)markup+=lineSVG(p(g.a),p(g.b),g.color,g.width||1.4,g.dash);
    for(const l of this.model.labels){if(l.segment){const [a,b]=l.segment.map(p);if(Math.hypot(b[0]-a[0],b[1]-a[1])<18)continue}let q=p(l.p);if(l.topOnly&&this.el<0)continue;if(q[0]<25||q[0]>w-25||q[1]<15||q[1]>h-10)continue;markup+=textSVG(q,l.text,l.color,l.dy)}
    // Small world-axis orientation indicator, independent of zoom.
    const origin=[42,h-39],axis=q=>[origin[0]+dot(q,basis.right)*24,origin[1]-dot(q,basis.up)*24];
    for(const [q,c,t] of [[[1,0,0],GREEN,'X'],[[0,1,0],BLUE,'Y'],[[0,0,1],ORANGE,'Z']]){const a=axis(q);if(Math.hypot(a[0]-origin[0],a[1]-origin[1])>4){markup+=lineSVG(origin,a,c,2)+textSVG([a[0]+(a[0]-origin[0])*.22,a[1]+(a[1]-origin[1])*.22],t,c,4,11)}}
    this.overlay.innerHTML=markup;this.zoomValue.textContent=Math.round(this.zoom*100)+'%';this.angles.textContent='方位 '+Math.round(this.az)+'°　仰角 '+Math.round(this.el)+'°';this.root.querySelectorAll('[data-camera]').forEach(b=>{if(['iso','top','front'].includes(b.dataset.camera)){let active=b.dataset.camera==='iso'&&this.az===this.homeAz&&this.el===32||b.dataset.camera==='top'&&this.el===90||b.dataset.camera==='front'&&this.az===0&&this.el===0;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}})
  }
}
