export const rad=d=>d*Math.PI/180;
export const deg=r=>r*180/Math.PI;
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
export const dir=d=>[Math.cos(rad(d)),Math.sin(rad(d))];
export const tri=(base,angle)=>({height:base*Math.tan(rad(angle)),hyp:base/Math.cos(rad(angle)),sin:Math.sin(rad(angle)),cos:Math.cos(rad(angle)),tan:Math.tan(rad(angle))});
export const rafter=(run,pitch,overhang)=>({rise:run*pitch/10,length:(run+overhang)*Math.hypot(1,pitch/10),angle:deg(Math.atan(pitch/10)),run:run+overhang,totalRise:(run+overhang)*pitch/10});
export const hip=(a,b,h)=>({plan:Math.hypot(a,b),length:Math.hypot(a,b,h),planAngle:deg(Math.atan2(b,a)),slope:deg(Math.atan2(h,Math.hypot(a,b))),pitchA:10*h/a,pitchB:10*h/b});
export const rotate=(x,y,angle)=>[x*Math.cos(rad(angle))-y*Math.sin(rad(angle)),x*Math.sin(rad(angle))+y*Math.cos(rad(angle))];
export function clip(poly,f){const result=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],fa=f(a),fb=f(b),ia=fa>=-1e-8,ib=fb>=-1e-8;if(ia)result.push(a);if(ia!==ib){let t=fa/(fa-fb);result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return result.filter((p,i)=>dist(p,result[(i+result.length-1)%result.length])>1e-7);}
export function stair(w,nose,count,post=0){
  const turn=90/count, boards=[];
  for(let i=0;i<count;i++){
    const a=dir(i*turn), b=dir((i+1)*turn),lo=i===0?-nose:0;
    const boundary=post>0?[[post,lo],[w,lo],[w,w],[0,w],[0,post],[post,post]]:[[0,lo],[w,lo],[w,w],[0,w]];
    const poly=clip(clip(boundary,p=>cross(a,p)+nose),p=>-cross(b,p));
    const edges=poly.map((p,j)=>{const q=poly[(j+1)%poly.length];const near=(k,v)=>Math.abs(p[k]-v)<1e-6&&Math.abs(q[k]-v)<1e-6;let label=near(0,w)?'右外周壁':near(1,w)?'上外周壁':Math.abs(cross(a,p)+nose)<1e-6&&Math.abs(cross(a,q)+nose)<1e-6?'段鼻':Math.abs(cross(b,p))<1e-6&&Math.abs(cross(b,q))<1e-6?'背面基準':post>0&&(near(0,post)||near(1,post))?'親柱側':'その他境界';
      return {p,q,label,length:dist(p,q),angle:deg(Math.atan2(q[1]-p[1],q[0]-p[0]))};});
    boards.push({poly,edges,area:Math.abs(poly.reduce((s,p,j)=>s+cross(p,poly[(j+1)%poly.length]),0))/2,angle:i*turn,front:a,back:b});
  }
  return {turn,boards};
}
