/* Original procedural isometric site animation. No external libraries or network. */
(function(root){
 const W=900,H=510,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 const DURATION=22;
 let camera=0,zoom=1;
 const P=(x,y,z=0)=>{
  const c=Math.cos(camera),s=Math.sin(camera),xx=x*c-y*s,yy=x*s+y*c;
  return [450+(xx-yy)*1.10*zoom,315+((xx+yy)*.47-z*.96)*zoom];
 };
 const C={ink:"#14383a",line:"#a8c4be",concrete:"#b9c9c1",front:"#839f94",right:"#56796f",brick:"#ae9178",brickDark:"#7d6658",brickTop:"#c4a68a",green:"#b7d7b9",road:"#46615d",glass:"#274b4a"};
 function poly(ctx,pts,fill,stroke,width=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
 function line(ctx,a,b,color,width=1){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function pt(ctx,x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 function box(ctx,x,y,z,w,d,h,top=C.concrete,front=C.front,right=C.right,stroke=null){
  const a=P(x,y,z),b=P(x+w,y,z),c=P(x+w,y+d,z),dd=P(x,y+d,z),A=P(x,y,z+h),B=P(x+w,y,z+h),CC=P(x+w,y+d,z+h),D=P(x,y+d,z+h);
  poly(ctx,[dd,c,CC,D],front,stroke);poly(ctx,[b,c,CC,B],right,stroke);poly(ctx,[A,B,CC,D],top,stroke);
 }
 function brickWall(ctx,x,y,z,w,d,h,axis){
  box(ctx,x,y,z,w,d,h,C.brickTop,C.brick,C.brickDark);
  // Courses and staggered mortar joints on the exposed face.
  const face=axis==="x"?w:d, v=axis==="x"?y+d:x+w;
  for(let row=1;row*7<h;row++){let zz=z+row*7;
   line(ctx,axis==="x"?P(x,v,zz):P(v,y,zz),axis==="x"?P(x+w,v,zz):P(v,y+d,zz),"#d0b5a188",.8);
   for(let k=(row%2?6:16);k<face;k+=20){
    const start=axis==="x"?P(x+k,v,zz-7):P(v,y+k,zz-7),end=axis==="x"?P(x+k,v,zz):P(v,y+k,zz);
    line(ctx,start,end,"#d0b5a177",.65)
   }
  }
 }
 function glass(ctx,pts){
  poly(ctx,pts,"#315a60","#d5e4de",1.25);
  const a=pts[0],b=pts[1],c=pts[2],d=pts[3];
  line(ctx,[(a[0]+b[0])/2,(a[1]+b[1])/2],[(c[0]+d[0])/2,(c[1]+d[1])/2],"#91b6b9",.9);
  poly(ctx,[d,c,[c[0]-8,c[1]+8],[d[0]+4,d[1]+7]],"#a3d9d533");
 }
 function drawFloor(ctx,x,y,z,w,d,h,frame,masonry,finish,idx){
  if(frame<=.01)return;
  ctx.save();ctx.globalAlpha=Math.min(1,frame*4);
  let wallH=Math.max(8,h-13),base=z+5;
  box(ctx,x-4,y-4,z,w+8,d+8,5,"#d3ded4","#9fb7aa","#73998a");
  // Structure rises from its own slab; successive floor frames are completed before the next floor.
  for(const [cx,cy] of [[x,y],[x+w/2-5,y],[x+w-10,y],[x,y+d-10],[x+w/2-5,y+d-10],[x+w-10,y+d-10]]){
    box(ctx,cx,cy,base,10,10,wallH*frame,"#d1ded1","#a5b8ac","#718e84");
  }
  if(frame>.75) {ctx.save();ctx.globalAlpha=ease((frame-.75)/.25);box(ctx,x-5,y-5,base+wallH,w+10,d+10,5,"#d6e3d7","#a1b4aa","#738f85");ctx.restore()}
  if(masonry>.01){
   ctx.save();ctx.globalAlpha=masonry;const bay=w/2;
   for(let i=0;i<2;i++){
    const xx=x+i*bay+10,ww=bay-19,windowW=Math.min(42,ww-12),wx=xx+(ww-windowW)/2,wh=wallH*masonry;
    brickWall(ctx,xx,y+d-9,base,ww,9,wh,"x");
    if(masonry>.65)glass(ctx,[P(wx,y+d+.4,base+wallH*.22),P(wx+windowW,y+d+.4,base+wallH*.22),P(wx+windowW,y+d+.4,base+wallH*.82),P(wx,y+d+.4,base+wallH*.82)]);
   }
   for(let i=0;i<2;i++){const yy=y+i*d/2+10;brickWall(ctx,x+w-9,yy,base,9,d/2-18,wallH*masonry,"y")}
   ctx.restore()
  }
  if(finish>.001){
   ctx.save();ctx.globalAlpha=finish;
   // Finished plaster facade, blue-grey glazing and dark architectural accent panels.
   box(ctx,x-.9,y+d-8,base,w+1,8,wallH,"#f5f3e9","#efeee4","#b2c2ba");
   box(ctx,x+w-7,y,base,7,d,wallH,"#eceee6","#e4e7df","#aabcb5");
   const bay=w/2;
   for(let i=0;i<2;i++){
    const wx=x+i*bay+bay*.17,ww=bay*.65,low=base+wallH*(idx===0&&i===0?.02:.17),high=base+wallH*.83;
    glass(ctx,[P(wx,y+d+.7,low),P(wx+ww,y+d+.7,low),P(wx+ww,y+d+.7,high),P(wx,y+d+.7,high)]);
    if(idx>0){box(ctx,wx-4,y+d+.4,base-1,ww+8,10,3,"#e5ece4","#c3d1c9","#819d91");const yy=y+d+10.5;poly(ctx,[P(wx-4,yy,base+2),P(wx+ww+4,yy,base+2),P(wx+ww+4,yy,base+wallH*.28),P(wx-4,yy,base+wallH*.28)],"#7eabb591","#d4e2de",1)}
   }
   for(let i=0;i<2;i++){const yy=y+i*d/2+d*.1,dd=d*.28;glass(ctx,[P(x+w+.6,yy,base+wallH*.22),P(x+w+.6,yy+dd,base+wallH*.22),P(x+w+.6,yy+dd,base+wallH*.81),P(x+w+.6,yy,base+wallH*.81)])}
   box(ctx,x+w*.46,y+d+1,base,w*.08,4,wallH,"#9baea1","#698e82","#486b64");
   ctx.restore()
  }
  ctx.restore()
 }
 function wireBox(ctx,x,y,z,w,d,h,alpha=1){
  const pts=[P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z),P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)];
  ctx.save();ctx.globalAlpha=alpha;for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])line(ctx,pts[a],pts[b],"#77d6ea",1.55);
  ctx.restore()
 }
 function blueprint(ctx,bx,by,bw,bd,fh,floors,phase,opacity){
  ctx.save();ctx.globalAlpha=opacity;
  const layout=ease(phase/1.5),height=ease((phase-1.1)/2.25);
  const corners=[P(bx-9,by-9,2),P(bx+bw+9,by-9,2),P(bx+bw+9,by+bd+9,2),P(bx-9,by+bd+9,2)];
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];line(ctx,a,[a[0]+(b[0]-a[0])*layout,a[1]+(b[1]-a[1])*layout],"#b2edfa",2)}
  for(let i=1;i<=2;i++){line(ctx,P(bx+bw*i/3,by,2),P(bx+bw*i/3,by+bd*layout,2),"#59b5d4",1.1)}
  line(ctx,P(bx,by+bd/2,2),P(bx+bw*layout,by+bd/2,2),"#59b5d4",1.1);
  for(let i=0;i<floors;i++){const p=clamp(height*floors-i);if(p>0)wireBox(ctx,bx,by,12+i*fh,bw,bd,fh*p,.82)}
  ctx.restore()
 }
 function truck(ctx,x,y,phase){
  const z=3,shadow=[P(x-6,y-5,0),P(x+70,y-5,0),P(x+70,y+33,0),P(x-6,y+33,0)];poly(ctx,shadow,"#102c2a66");
  box(ctx,x,y,z,52,28,10,"#8ba6a0","#53716b","#395b55");
  box(ctx,x+49,y,z+3,23,28,24,"#c6dbca","#85ad99","#507c6c");
  box(ctx,x+52,y+1,z+17,18,26,8,"#d2e6d3","#597d73","#365851");
  box(ctx,x+3,y+3,z+11,44,23,11,"#b1977c","#947d68","#705b4e");
  for(const off of [11,56]){const [xx,yy]=P(x+off,y+29,5);pt(ctx,xx,yy,7,"#1a3234");pt(ctx,xx,yy,3,"#a1b5a8");line(ctx,[xx,yy],[xx+Math.cos(phase*15)*3,yy+Math.sin(phase*15)*3],"#d4e2d7",1.3)}
 }
 function worker(ctx,x,y,phase){
  const [xx,yy]=P(x,y,1),s=Math.sin(phase*8);
  ctx.save();ctx.lineCap="round";
  line(ctx,[xx,yy-10],[xx,yy-4],"#e0d8ae",4);
  line(ctx,[xx,yy-4],[xx-3+s*2,yy+1],"#263e3d",2);line(ctx,[xx,yy-4],[xx+3-s*2,yy+1],"#263e3d",2);
  line(ctx,[xx,yy-8],[xx+4-s*2,yy-5],"#d4b899",1.4);pt(ctx,xx,yy-13,2.6,"#cdb89b");pt(ctx,xx,yy-15,3.5,"#e3dfbb");ctx.restore()
 }
 function crane(ctx,t,roofHeight,buildX,buildY){
  const x=116,y=-128,top=215,base=P(x,y,6),head=P(x,y,top),r=13;
  box(ctx,x-18,y-18,0,36,36,8,"#bdc3a3","#8c997e","#657b69");
  // Lattice tower (two rails and diagonal trusses).
  const a=P(x-r,y,8),b=P(x+r,y,8),A=P(x-r,y,top),B=P(x+r,y,top);
  line(ctx,a,A,"#b2c4a5",3);line(ctx,b,B,"#cbd2ac",3);
  for(let z=10;z<top-17;z+=18){line(ctx,P(x-r,y,z),P(x+r,y,z+18),"#97b099",1.8);line(ctx,P(x+r,y,z),P(x-r,y,z+18),"#809d89",1.4)}
  const tip=P(x-230,y+80,top),counter=P(x+66,y-5,top);
  line(ctx,tip,counter,"#d1d5a9",5);line(ctx,head,P(x,y,top+30),"#cdd5b1",3);
  line(ctx,P(x,y,top+30),tip,"#a9c5aa",1.6);line(ctx,P(x,y,top+30),counter,"#a9c5aa",1.6);
  for(let k=0;k<10;k++){let p=k/10,q=(k+1)/10;line(ctx,[tip[0]+(counter[0]-tip[0])*p,tip[1]+(counter[1]-tip[1])*p],[tip[0]+(counter[0]-tip[0])*q,tip[1]+(counter[1]-tip[1])*q-8],"#9cac90",1)}
  box(ctx,x+43,y-15,top-7,27,22,17,"#c1c8aa","#95a08c","#697d6d");
  box(ctx,x-15,y-12,top-14,22,20,17,"#d5e0ca","#91b5a6","#5c897b");
  // Continuous trolley travels out/in along jib; hook moves between ground and upper floor.
  const cycle=t%8,travel=cycle<1.7?ease(cycle/1.7):cycle<4.4?1:cycle<6.5?1-ease((cycle-4.4)/2.1):0;
  const tx=x-220+travel*155,ty=y+76-travel*53,trolley=P(tx,ty,top-6);
  pt(ctx,...trolley,4,"#d9e3c9");
  const targetZ=Math.min(top-25,Math.max(12,roofHeight+13));
  const lift=cycle<1?ease(cycle):cycle<4.4?1:cycle<6.5?1-ease((cycle-4.4)/2.1):0;
  const hz=12+(targetZ-12)*lift,hook=P(tx,ty,hz);
  line(ctx,trolley,hook,"#e1e7cd",1.6);
  const loadW=25,loadD=18;
  line(ctx,hook,P(tx-loadW/2,ty-loadD/2,hz-7),"#d4dfc7",1);line(ctx,hook,P(tx+loadW/2,ty+loadD/2,hz-7),"#d4dfc7",1);
  box(ctx,tx-loadW/2,ty-loadD/2,hz-12,loadW,loadD,6,"#b8caba","#8ca99b","#648778");
 }
 function drawScene(ctx,time,floors=2,options={}){
  floors=Math.max(1,Math.min(6,Math.round(floors)||2));
  const phase=options.static?20.2:((time%DURATION)+DURATION)%DURATION;
  const activity=Number.isFinite(options.motionTime)?options.motionTime:time;
  const ratio=clamp(options.ratio||1,.55,1.6),bw=156*Math.sqrt(ratio),bd=112/Math.sqrt(ratio),bx=-bw/2-20,by=-bd/2+8,fh=Math.min(51,176/floors);
  camera=.075*Math.sin(phase/DURATION*Math.PI*2);zoom=.96+.045*ease(phase/4);
  const finish=ease((phase-15)/3.2),wire=1-ease((phase-3.3)/1.8),foundation=ease((phase-3)/2.7);
  const gradient=ctx.createLinearGradient(0,0,W,H);
  gradient.addColorStop(0,phase<4.3?"#10283e":"#122c32");
  gradient.addColorStop(1,phase<4.3?"#1c425c":"#23453f");ctx.clearRect(0,0,W,H);if(!options.ambient){ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);}
  if(!options.ambient){ctx.save();ctx.globalAlpha=.19;for(let i=0;i<W;i+=30)line(ctx,[i,0],[i,H],"#83c9d0",.65);for(let i=0;i<H;i+=30)line(ctx,[0,i],[W,i],"#83c9d0",.65);ctx.restore();}
  const scan=(phase/DURATION)*W,g=ctx.createLinearGradient(scan-85,0,scan+85,0);g.addColorStop(0,"#8dd8b900");g.addColorStop(.5,"#8dd8b91d");g.addColorStop(1,"#8dd8b900");if(!options.ambient){ctx.fillStyle=g;ctx.fillRect(Math.max(0,scan-85),0,170,H);}
  // Color, geometry and textures progress along the illustrative sequence.
  const gx=-222,gy=-158,gw=444,gd=316;
  ctx.save();ctx.globalAlpha=Math.max(.07,1-wire);
  box(ctx,gx,gy,-9,gw,gd,10,"#48665e","#284b45","#213d39");
  poly(ctx,[P(gx,gy+gd-54,1),P(gx+gw,gy+gd-54,1),P(gx+gw,gy+gd,1),P(gx,gy+gd,1)],"#3e5754");
  for(let x=gx+12;x<gx+gw-15;x+=42)line(ctx,P(x,gy+gd-26,2),P(x+22,gy+gd-26,2),"#8c9f8d",1.7);
  if(foundation>.01){
    box(ctx,bx-14,by-14,0,bw+28,bd+28,4,"#8c9e87","#657e6e","#45675b");
    box(ctx,bx-9,by-9,4,bw+18,bd+18,8*foundation,"#c4ceba","#92a99b","#6b8e80")
  }
  ctx.restore();
  ctx.save();ctx.setLineDash([5,5]);poly(ctx,[P(-160,-115,2),P(105,-115,2),P(105,91,2),P(-160,91,2)],null,"#a9d3c8",1.5);ctx.restore();
  if(wire>.01)blueprint(ctx,bx,by,bw,bd,fh,floors,phase,wire);
  if(phase>3.6){
   const machinery=ease((phase-3.6)/1.1)*(1-ease((phase-17.3)/2));
   ctx.save();ctx.globalAlpha=machinery;
   for(let row=0;row<3;row++)for(let i=0;i<4;i++)box(ctx,-190+i*14,-118+row*12,2,12,10,7+(row%2)*3,"#c7aa8d","#a88d74","#806b59");
   for(let i=0;i<4;i++)box(ctx,144+i*10,70,1,8,26,5,"#b7c7bd","#809d93","#57776c");
   for(let i=0;i<5;i++)line(ctx,P(-175+i*5,79,4),P(-175+i*5,125,4),"#a8b9b2",1.6);
   ctx.restore();
   const step=5.2/floors;let completed=0;
   for(let i=0;i<floors;i++){
    const frame=ease((phase-5.4-i*step)/(step*.88)),masonry=ease((phase-10.6-i*3.6/floors)/(3.6/floors));
    if(frame>.01){drawFloor(ctx,bx,by,12+i*fh,bw,bd,fh,frame,masonry,finish,i);completed=i+frame}
   }
   if(finish>.01){ctx.save();ctx.globalAlpha=finish;
    // Roof parapet, entry paving and small planted trees in the finished visualization.
    let z=12+floors*fh-3;
    box(ctx,bx-3,by-3,z,bw+6,4,6,"#e5ece4","#c4d2c9","#8da89c");box(ctx,bx+bw-1,by-3,z,4,bd+6,6,"#e5ece4","#c4d2c9","#8da89c");
    box(ctx,bx-3,by+bd-1,z,bw+6,4,6,"#e5ece4","#c4d2c9","#8da89c");
    box(ctx,bx-5,by+bd+12,0,bw+10,18,2,"#c5cec1","#8ba498","#617d73");
    for(const [x,y] of [[-151,75],[130,65],[132,-100]]){const base=P(x,y,1),top=P(x,y,21);line(ctx,base,top,"#7f7965",3);pt(ctx,top[0],top[1]-7,11,"#6da689");pt(ctx,top[0]-5,top[1]-11,7,"#91bb96");pt(ctx,top[0]+6,top[1]-9,6,"#507e70")}
    ctx.restore()
   }
   if(machinery>.005){ctx.save();ctx.globalAlpha=machinery;crane(ctx,activity,12+completed*fh,bx,by);const move=(activity/10)%1;truck(ctx,-208+move*355,gy+gd-49,activity);worker(ctx,-142+8*Math.sin(activity*.7),76,activity);worker(ctx,117+11*Math.sin(activity*.55+1),58,activity+.7);ctx.restore()}
  }
  // Animated technical guides; softly fade with the blueprint.
  const d1=P(-160,96,2),d2=P(105,96,2);line(ctx,d1,d2,"#a5ccad",1.05);line(ctx,[d1[0]-4,d1[1]+5],[d1[0]+4,d1[1]-5],"#a5ccad");line(ctx,[d2[0]-4,d2[1]+5],[d2[0]+4,d2[1]-5],"#a5ccad");
  // Seamless fade at loop boundary; intentionally not a full-page flashing effect.
  if(!options.static&&phase>21.4){ctx.fillStyle="rgba(16,40,54,"+(ease((phase-21.4)/.6)*.78)+")";ctx.fillRect(0,0,W,H)}
  const stage=phase<3.6?"Blueprint":phase<5.4?"Foundation":phase<10.6?"Structural frame":phase<15?"Brickwork":phase<18.5?"Finishing":"Reality";
  const stageIndex=["Blueprint","Foundation","Structural frame","Brickwork","Finishing","Reality"].indexOf(stage);
  return {phase,completed:phase>=10.6?floors:Math.min(floors,Math.max(0,(phase-5.4)/5.2*floors)),progress:Math.round(phase/DURATION*100),stage,stageIndex};
 }
 root.BuildCalcScene={draw:drawScene,width:W,height:H,duration:DURATION,stages:[{label:"Blueprint",time:0},{label:"Foundation",time:3.65},{label:"Frame",time:5.5},{label:"Brickwork",time:10.7},{label:"Finishing",time:15.1},{label:"Reality",time:19.8}]};
})(typeof window!=="undefined"?window:globalThis);
