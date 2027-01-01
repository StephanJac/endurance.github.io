/* Pace Pilot 3D: original procedural WebGL geometry, perspective, animation and lighting.
   No third-party libraries, images, sound or network calls. */
(function(root){
  "use strict";
  const PI=Math.PI,TAU=2*PI;
  const V={
    add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),mul:(a,n)=>a.map(v=>v*n),
    dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    unit:a=>{const d=Math.hypot(...a);return d>1e-8?a.map(v=>v/d):[0,1,0];},
    lerp:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  };
  const RGB=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
  const C=Object.fromEntries(Object.entries({
    sky:'adcbd1',grass:'52735e',grass2:'466553',grass3:'5c795f',shoulder:'82916b',road:'343e46',road2:'3a464d',
    line:'d9deda',post:'e8e7d6',reflector:'ebaa52',tree:'31594c',tree2:'416b56',trunk:'6b5344',mountain:'67878b',mountain2:'789b9e',snow:'dce7e1',
    lime:'c6f452',limeDark:'719b37',tire:'172229',rim:'b2c4cb',spoke:'738890',metal:'a0b1b8',dark:'17242f',
    jersey:'bad74d',jerseyD:'789839',shorts:'263947',skin:'c49c7a',helmet:'e0e9e9',helmetD:'435b67',
    shoe:'cdd7db',glass:'253b44',arch:'263d49',white:'e9f1ef'
  }).map(([k,v])=>[k,RGB(v)]));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  function perspective(fov,aspect,near,far){
    const f=1/Math.tan(fov/2),nf=1/(near-far);
    return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
  }
  function lookAt(eye,target,up=[0,1,0]){
    const z=V.unit(V.sub(eye,target)),x=V.unit(V.cross(up,z)),y=V.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1]);
  }
  function mul4(a,b){
    const r=new Float32Array(16);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[i+j*4]+=a[i+k*4]*b[k+j*4];
    return r;
  }
  function transformPoint(m,p){
    return [0,1,2,3].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
  }
  // An interleaved mesh buffer (position, normal, colour), regenerated in small batches.
  class Mesh{
    constructor(){this.buf=new Float32Array(9*3*18000);this.n=0;this.matrix=null;}
    reset(){this.n=0;this.matrix=null;return this;}
    p(p){return this.matrix?this.matrix(p):p;}
    triangle(a,b,c,color,up=false){
      a=this.p(a);b=this.p(b);c=this.p(c);
      let n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
      if(up&&n[1]<0)n=V.mul(n,-1);
      if(this.n+27>this.buf.length){const b=new Float32Array(this.buf.length*2);b.set(this.buf);this.buf=b;}
      for(let p of [a,b,c]){this.buf.set(p,this.n);this.n+=3;this.buf.set(n,this.n);this.n+=3;this.buf.set(color,this.n);this.n+=3;}
    }
    quad(a,b,c,d,col,up=false){this.triangle(a,b,c,col,up);this.triangle(a,c,d,col,up);}
    cylinder(a,b,r0,r1,col,sides=8,caps=true){
      const axis=V.unit(V.sub(b,a)),q=V.unit(V.cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])),w=V.cross(axis,q);
      const ring=(p,r,i)=>{const t=TAU*i/sides;return V.add(p,V.add(V.mul(q,r*Math.cos(t)),V.mul(w,r*Math.sin(t))));};
      for(let i=0;i<sides;i++){
        const aa=ring(a,r0,i),ab=ring(a,r0,i+1),ba=ring(b,r1,i),bb=ring(b,r1,i+1);
        this.quad(aa,ab,bb,ba,col);if(caps){this.triangle(a,ab,aa,col);this.triangle(b,ba,bb,col);}
      }
    }
    ellipsoid(c,r,col,lat=7,lon=10,rot=0){
      const cos=Math.cos(rot),sin=Math.sin(rot);
      const p=(i,j)=>{const a=PI*i/lat,b=TAU*j/lon,x=r[0]*Math.sin(a)*Math.cos(b),y=r[1]*Math.cos(a),z=r[2]*Math.sin(a)*Math.sin(b);return [c[0]+x,c[1]+y*cos-z*sin,c[2]+y*sin+z*cos];};
      for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){
        const a=p(i,j),b=p(i+1,j),cc=p(i+1,j+1),d=p(i,j+1);
        if(i>0)this.triangle(a,b,d,col);if(i<lat-1)this.triangle(b,cc,d,col);
      }
    }
    torus(c,major,minor,col,segments=32,sides=5){
      const p=(i,j)=>{let a=TAU*i/segments,b=TAU*j/sides,r=major+minor*Math.cos(b);return[c[0]+minor*Math.sin(b),c[1]+r*Math.cos(a),c[2]+r*Math.sin(a)];};
      for(let i=0;i<segments;i++)for(let j=0;j<sides;j++)this.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col);
    }
    box(c,r,col){
      const p=(x,y,z)=>[c[0]+x*r[0],c[1]+y*r[1],c[2]+z*r[2]];
      const a=p(-1,-1,-1),b=p(1,-1,-1),cc=p(1,-1,1),d=p(-1,-1,1),e=p(-1,1,-1),f=p(1,1,-1),g=p(1,1,1),h=p(-1,1,1);
      this.quad(a,b,cc,d,col);this.quad(e,h,g,f,col);this.quad(a,e,f,b,col);this.quad(b,f,g,cc,col);this.quad(cc,g,h,d,col);this.quad(d,h,e,a,col);
    }
    get data(){return this.buf.subarray(0,this.n);}
  }
  const routeX=d=>2.4*Math.sin(d*.045)+1.15*Math.sin(d*.093);
  // One shared elevation model for the live scene AND the elevation profile.
  // Time defines the six arcade sectors; the visual grades are deliberately pronounced.
  const COURSE_SPEED=8, SECTOR_LENGTH=10, BLEND=.65;
  const GRADES=[.02,.18,0,-.18,.24,0];
  const smooth=u=>u*u*(3-2*u);
  const transition=(t,b)=>clamp((t-b+BLEND)/(2*BLEND),0,1);
  function gradeAt(t){
    let g=GRADES[0];
    for(let i=1;i<GRADES.length;i++)g+=(GRADES[i]-GRADES[i-1])*smooth(transition(t,i*SECTOR_LENGTH));
    return g;
  }
  function courseElevation(t){
    let h=GRADES[0]*t;
    for(let i=1;i<GRADES.length;i++){
      const b=i*SECTOR_LENGTH,u=transition(t,b);
      const integral=t<=b-BLEND?0:t>=b+BLEND?t-b:2*BLEND*(u*u*u-.5*u*u*u*u);
      h+=(GRADES[i]-GRADES[i-1])*integral;
    }
    return COURSE_SPEED*h;
  }
  const routeY=d=>courseElevation(d/COURSE_SPEED);
  function sceneBasis(distance,elapsed=distance/COURSE_SPEED){
    const x0=routeX(distance),courseDistance=COURSE_SPEED*elapsed,y0=routeY(courseDistance);
    const dx=(routeX(distance+.1)-routeX(distance-.1))/.2;
    const dy=gradeAt(elapsed);
    const forward=V.unit([dx,dy,-1]),right=V.unit(V.cross(forward,[0,1,0])),up=V.unit(V.cross(right,forward));
    return {x0,y0,forward,right,up,point:(s,x=0,lift=0)=>[routeX(distance+s)-x0+x,routeY(courseDistance+s)-y0+lift,-s]};
  }
  // With the rider facing local -Z, the top of the crank/wheel must travel
  // toward -Z first. Both left and right pedals use the same forward rotation.
  const radialPoint=(center,r,a,x=center[0])=>[x,center[1]+r*Math.cos(a),center[2]-r*Math.sin(a)];
  const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
  function bike(mesh,basis,phase,wheelPhase,elapsed,power){
    // Bicycle + rider are modeled at life-sized coordinates. A rear three-quarter view exposes wheels/frame.
    const {forward,right,up}=basis;
    const lift=.025;
    mesh.matrix=p=>V.add(V.add(V.mul(right,p[0]),V.mul(up,p[1]+lift)),V.mul(forward,-p[2]));
    const tube=(a,b,r,col=C.lime,sides=7)=>mesh.cylinder(a,b,r,r,col,sides,false);
    const rear=[0,.35,.74],front=[0,.35,-.73],bb=[0,.45,.05],seat=[0,1.02,.18],head=[0,1.000,-.48],headLow=[0,.79,-.56];
    // Metallic rims, tires, rotating spokes and axle hubs.
    for(const hub of [rear,front]){
      mesh.torus(hub,.318,.033,C.tire,34,6);mesh.torus(hub,.282,.018,C.rim,28,5);
      mesh.cylinder([-.085,hub[1],hub[2]],[.085,hub[1],hub[2]],.037,.037,C.metal,10);
      for(let i=0;i<12;i++){
        const a=wheelPhase+i*TAU/12,side=i%2?.052:-.052;
        tube([side,hub[1],hub[2]],radialPoint(hub,.28,a,0),.0055,C.spoke,4);
      }
      // A single visible rotating rim/valve marker avoids the optical ambiguity of identical spokes.
      tube(radialPoint(hub,.265,wheelPhase,.02),radialPoint(hub,.30,wheelPhase,.022),.009,C.white,5);
    }
    // Main triangle, rear stays, fork and contact points.
    tube(bb,seat,.043);tube(seat,head,.043);tube(headLow,bb,.046);tube(head,headLow,.047,C.limeDark);
    for(const side of [-1,1]){
      tube([0,seat[1]-.06,seat[2]],[side*.071,rear[1],rear[2]],.023,C.limeDark);
      tube([side*.06,bb[1],bb[2]],[side*.071,rear[1],rear[2]],.025);
      tube([side*.065,headLow[1],headLow[2]],[side*.07,front[1],front[2]],.028);
    }
    tube(seat,[0,1.11,.20],.021,C.metal);
    mesh.ellipsoid([0,1.115,.20],[.085,.029,.15],C.dark,5,8);
    tube(head,[0,1.08,-.66],.023,C.metal);
    tube([-.25,1.075,-.67],[.25,1.075,-.67],.023,C.dark);
    for(let side of [-1,1]){
      tube([side*.25,1.075,-.67],[side*.25,1.045,-.79],.024,C.dark);
      tube([side*.25,1.045,-.79],[side*.25,.955,-.74],.023,C.dark);
    }
    // Bottle, crank ring, pedals and chain.
    mesh.cylinder([0,.63,.03],[0,.82,-.10],.043,.038,C.white,7);
    mesh.cylinder([-.013,.45,.05],[.018,.45,.05],.104,.104,C.metal,12);
    tube([.065,.51,.05],[.06,.40,.73],.011,C.dark,4);
    for(const side of [-1,1]){
      const a=phase+(side===1?PI:0),foot=radialPoint(bb,.175,a,side*.132);
      tube([side*.06,.45,.05],[side*.132,foot[1],foot[2]],.021,C.metal);
      tube([side*.085,foot[1],foot[2]],[side*.19,foot[1],foot[2]],.015,C.dark);
      const hip=[side*.105,1.155,.16],ankle=[side*.135,foot[1]+.04,foot[2]+.035],knee=[side*.128,(hip[1]+ankle[1])*.5+.045,(hip[2]+ankle[2])*.5-.19];
      tube(hip,knee,.075,C.shorts,10);mesh.ellipsoid(knee,[.052,.053,.052],C.skin,5,7);
      tube(knee,ankle,.043,C.skin,8);mesh.ellipsoid([foot[0],foot[1]+.035,foot[2]-.028],[.055,.035,.101],C.shoe,5,8);
    }
    // Rider's torso, jersey block, hips and arms.
    const sway=.013*Math.sin(phase*2);
    mesh.ellipsoid([sway,1.16,.19],[.165,.115,.145],C.shorts,7,10);
    mesh.ellipsoid([sway,1.325,-.045],[.185,.155,.29],C.jersey,9,12,.44);
    mesh.ellipsoid([sway,1.302,.115],[.15,.095,.105],C.jerseyD,6,9,.35);
    // Geometric panel across the back of the jersey (no brand marks).
    mesh.box([sway,1.405,.115],[.118,.015,.082],C.dark);
    for(const side of [-1,1]){
      const shoulder=[sway+side*.155,1.35,-.265],elbow=[side*.23,1.20,-.35],hand=[side*.25,1.09,-.67];
      tube(shoulder,elbow,.054,C.jersey,8);mesh.ellipsoid(elbow,[.042,.045,.043],C.skin,5,7);
      tube(elbow,hand,.034,C.skin,8);mesh.ellipsoid(hand,[.043,.032,.048],C.dark,5,7);
    }
    tube([sway,1.39,-.27],[sway,1.49,-.38],.057,C.skin,8);
    mesh.ellipsoid([sway,1.50,-.40],[.094,.12,.11],C.skin,7,9,-.15);
    mesh.ellipsoid([sway,1.565,-.39],[.118,.085,.139],C.helmet,8,12,-.14);
    mesh.ellipsoid([sway,1.554,-.30],[.085,.04,.034],C.helmetD,5,8);
    mesh.ellipsoid([sway,1.49,-.495],[.09,.025,.03],C.glass,5,9);
    // A slim rear light beneath the saddle.
    mesh.box([0,1.08,.345],[.03,.024,.016],RGB('ef6056'));
    mesh.matrix=null;
  }
  function terrain(mesh,basis,dist,elapsed){
    const point=basis.point;
    // Ground strips extend to the visible horizon; road and shoulder follow a curved elevation.
    const strips=[[-34,-10,C.grass3],[-10,-3.65,C.grass],[-3.65,-3.1,C.shoulder],[-3.1,3.1,C.road], [3.1,3.65,C.shoulder],[3.65,10,C.grass],[10,34,C.grass2]];
    const elevation=(s,x)=>Math.abs(x)<4?0:-.04*Math.max(0,Math.abs(x)-4)+.11*Math.sin(s*.13+x*.9);
    const ground=(s,x)=>point(s,x,elevation(s,x));
    const begin=-12,end=174,step=2;
    for(let s=begin;s<end;s+=step){
      for(const [a,b,color] of strips){
        const shade=color===C.road?(Math.floor((dist+s)/6)%2?C.road:C.road2):mix(color,C.grass2,.10*hash(Math.floor((dist+s)/5)));
        mesh.quad(ground(s,a),ground(s+step,a),ground(s+step,b),ground(s,b),shade,true);
      }
      for(const side of [-1,1]){
        const x=side*2.88;
        mesh.quad(point(s,x-.045,.018),point(s+step,x-.045,.018),point(s+step,x+.045,.018),point(s,x+.045,.018),C.line,true);
      }
    }
    const phase=Math.floor((dist+begin)/10)*10;
    for(let world=phase;world<dist+end;world+=10){
      const s=world-dist;
      if(s+4<begin)continue;
      mesh.quad(point(s,-.045,.019),point(s+4,-.045,.019),point(s+4,.045,.019),point(s,.045,.019),C.line,true);
    }
    // Two distant low-poly ridges with snow on high summits; move subtly relative to the rider.
    for(let layer=0;layer<2;layer++){
      const dz=layer?198:178,peakCol=layer?C.mountain2:C.mountain;
      for(let i=-6;i<6;i++){
        const left=i*24-12,peak=left+11+8*hash(i+layer*11),right=left+24;
        const h=16+23*hash(i*9+layer*7+2);
        const y=point(174,0,0)[1]-3;
        mesh.triangle([left,y-6,-dz],[right,y-6,-dz],[peak,y+h,-dz],peakCol);
        if(h>15){
          const p=[peak,y+h,-dz-.006],l=V.lerp(p,[left,y-6,-dz],.26),r=V.lerp(p,[right,y-6,-dz],.26);
          mesh.triangle(p,[l[0],l[1],l[2]+.01],[r[0],r[1],r[2]+.01],C.snow);
        }
      }
    }
    // Repeated roadside markers and original procedural alpine trees.
    const f=Math.floor((dist-8)/9);
    for(let i=f;i<=Math.floor((dist+126)/9);i++){
      const s=i*9-dist;
      for(let side of [-1,1]){
        const y=point(s,side*3.47,0);
        mesh.box([y[0],y[1]+.23,y[2]],[.044,.23,.043],C.post);
        mesh.box([y[0],y[1]+.33,y[2]+.044],[.045,.055,.006],C.reflector);
        const hsh=hash(i*9+side*7);
        if(hsh<.18)continue;
        const x=side*(5.2+6.5*hash(i*2+side*21)),pos=ground(s-2*hash(i),x),height=1.6+3.1*hash(i+side*37);
        mesh.cylinder(pos,[pos[0],pos[1]+height*.60,pos[2]],.10,.055,C.trunk,5,false);
        for(let l=0;l<3;l++){
          const baseY=pos[1]+height*(.18+l*.19),radius=height*(.265-l*.045);
          mesh.cylinder([pos[0],baseY,pos[2]],[pos[0],baseY+height*.48,pos[2]],radius,.018,l===1?C.tree2:C.tree,7,false);
        }
      }
    }
    // Direction arrow and finish arch, approaching the finish as the round ends.
    if(elapsed>=47){
      const remain=Math.max(0,60-elapsed),s=remain*COURSE_SPEED-1;
      const a=point(s,-3.5,0),b=point(s,3.5,0);
      mesh.box([a[0],a[1]+1.65,a[2]],[.13,1.65,.16],C.arch);
      mesh.box([b[0],b[1]+1.65,b[2]],[.13,1.65,.16],C.arch);
      const mid=V.lerp(a,b,.5);mesh.box([mid[0],mid[1]+3.2,mid[2]],[3.65,.25,.17],C.arch);
      for(let i=0;i<14;i++)for(let j=0;j<2;j++)mesh.box([mid[0]-3.4+i*.52,mid[1]+3.08+j*.24,mid[2]+.26],[.26,.12,.008],(i+j)%2?C.white:C.dark);
    }
    // Polygonal ground shadow below the bicycle, no blending required.
    const center=point(0,0,.024);
    for(let i=0;i<24;i++){
      const a=TAU*i/24,b=TAU*(i+1)/24;
      const p=t=>point(-1.12*Math.sin(t),.39*Math.cos(t),.024);
      mesh.triangle(center,p(a),p(b),mix(C.road,C.dark,.43),true);
    }
  }
  function geometry(distance,elapsed,power,phase,wheelPhase,mesh=new Mesh()){
    mesh.reset();const basis=sceneBasis(distance,elapsed);
    terrain(mesh,basis,distance,elapsed);bike(mesh,basis,phase,wheelPhase,elapsed,power);
    return mesh;
  }
  function camera(distance,aspect,elapsed=distance/COURSE_SPEED){
    const basis=sceneBasis(distance,elapsed);
    // Side-offset follow camera so the frame, both wheels and pedalling rider remain visible.
    // Keep the horizon stable; the bike tilts with the road but the camera
    // is not pitched along with it. Uphill and downhill are visibly distinct.
    const flatForward=V.unit([basis.forward[0],0,basis.forward[2]]);
    const eye=V.add(V.add(V.mul(basis.right,2.65),[0,2.12,0]),V.mul(flatForward,-4.4));
    const target=V.add(V.add(V.mul(basis.right,-.15),[0,.77,0]),V.mul(flatForward,3.0));
    const view=lookAt(eye,target),fov=aspect<1.15?64:52;
    return {eye,view,mvp:mul4(perspective(fov*PI/180,Math.max(.5,aspect),.08,235),view)};
  }
  const vertexShader=`
    precision highp float;
    attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor;
    uniform mat4 uMatrix; uniform vec3 uEye;
    varying mediump vec3 vColor; varying mediump float vFog;
    void main() {
      vec3 n=normalize(aNormal);
      vec3 light=normalize(vec3(-0.4,0.82,0.35));
      float shade=0.56+0.44*abs(dot(n,light));
      vColor=aColor*shade;
      vFog=smoothstep(48.0,226.0,distance(aPos,uEye));
      gl_Position=uMatrix*vec4(aPos,1.0);
    }`;
  const fragmentShader=`
    precision mediump float;
    varying mediump vec3 vColor; varying mediump float vFog;
    uniform vec3 uSky;
    void main(){gl_FragColor=vec4(mix(vColor,uSky,vFog),1.0);}`;
  function setup(gl){
    const shader=(type,source)=>{
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg||'Shader compilation failed');}
      return s;
    };
    const vert=shader(gl.VERTEX_SHADER,vertexShader),frag=shader(gl.FRAGMENT_SHADER,fragmentShader),program=gl.createProgram();
    gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
    gl.deleteShader(vert);gl.deleteShader(frag);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'WebGL program link failed');
    const buffer=gl.createBuffer();gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [name,offset] of [['aPos',0],['aNormal',12],['aColor',24]]){
      const location=gl.getAttribLocation(program,name);if(location>=0){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,36,offset);}
    }
    const uniforms={matrix:gl.getUniformLocation(program,'uMatrix'),eye:gl.getUniformLocation(program,'uEye'),sky:gl.getUniformLocation(program,'uSky')};
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    const sky=C.sky;
    return {draw(mesh,cam,w,h){
      gl.viewport(0,0,w,h);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.DYNAMIC_DRAW);
      gl.uniformMatrix4fv(uniforms.matrix,false,cam.mvp);gl.uniform3fv(uniforms.eye,cam.eye);gl.uniform3fv(uniforms.sky,sky);
      gl.drawArrays(gl.TRIANGLES,0,mesh.n/9);
    },dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
  }
  function mount(canvas,fallback){
    if(!canvas||!root)return null;
    let gl=null,engine=null,disposed=false,failed=false,observer=null,lastState=null;
    const mesh=new Mesh();let distance=0,phase=0,wheelPhase=0,lastElapsed=0,lastPaint=-1,lastStatus='';
    const unavailable=()=>{failed=true;canvas.hidden=true;if(fallback)fallback.hidden=false;};
    const available=()=>{canvas.hidden=false;if(fallback)fallback.hidden=true;failed=false;};
    try{
      gl=canvas.getContext('webgl',{antialias:true,alpha:false,depth:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{antialias:true,alpha:false,depth:true});
      if(!gl){unavailable();return null;}
      engine=setup(gl);available();
    }catch(error){unavailable();return null;}
    function resize(){
      if(disposed||failed)return;
      const r=canvas.getBoundingClientRect(),dpr=Math.max(1,Math.min(1.7,root.devicePixelRatio||1));
      if(!r.width||!r.height)return;
      const w=Math.min(1700,Math.round(r.width*dpr)),h=Math.min(1000,Math.round(r.height*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;lastPaint=-1;}
      if(lastState)render(lastState,true);
    }
    function render(state,force=false){
      if(disposed||failed||!engine)return;
      lastState=state;
      const e=Number(state.elapsed)||0,power=Number.isFinite(state.power)?state.power:170;
      if(e<lastElapsed){distance=0;phase=0;wheelPhase=0;lastElapsed=0;lastPaint=-1;}
      const dt=Math.max(0,e-lastElapsed);lastElapsed=e;
      const speed=5.1+clamp(power,0,360)/72-gradeAt(e)*8;
      distance+=dt*speed;wheelPhase=(wheelPhase+dt*speed/.35)%TAU;phase=(phase+dt*(6.5+clamp(power,0,360)/95))%TAU;
      if(!force&&e-lastPaint<.033&&lastStatus===state.status)return;
      lastPaint=e;lastStatus=state.status;
      if(!canvas.width||!canvas.height)return;
      try{engine.draw(geometry(distance,e,power,phase,wheelPhase,mesh),camera(distance,canvas.width/canvas.height,e),canvas.width,canvas.height);}catch(err){unavailable();}
    }
    const lost=e=>{e.preventDefault();unavailable();};
    const restored=()=>{try{engine=setup(gl);available();lastPaint=-1;resize();if(lastState)render(lastState,true);}catch(err){unavailable();}};
    canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
    if(root.ResizeObserver){observer=new root.ResizeObserver(resize);observer.observe(canvas);}
    else root.addEventListener('resize',resize);
    resize();
    return {render,dispose(){
      disposed=true;observer?.disconnect();if(!observer)root.removeEventListener('resize',resize);
      canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
      try{engine?.dispose();}catch(e){}
    }};
  }
  const api={Mesh,C,V,perspective,lookAt,mul4,transformPoint,geometry,camera,routeX,routeY,sceneBasis,gradeAt,courseElevation,radialPoint,mount};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root&&root.document)root.PacePilotScene=api;
})(typeof window!=='undefined'?window:null);

/* Pace Pilot — original Endurance Lab 360 game. No storage, network calls or external libraries. */
(function(root){
  "use strict";
  const SECTOR_SECONDS=10, MAX_POWER=360, MIN_EFFORT=80, MAX_EFFORT=320;
  const ROUTE=[
    {de:'Einrollen',en:'Rolling start',target:170,load:0, profile:0.18},
    {de:'Anstieg',en:'Climb',target:220,load:20, profile:0.72},
    {de:'Gegenwind',en:'Headwind',target:195,load:10, profile:0.48},
    {de:'Abfahrt',en:'Descent',target:145,load:-15,profile:0.13},
    {de:'Rampe',en:'Steep rise',target:235,load:25,profile:0.95},
    {de:'Zielgerade',en:'Finish straight',target:200,load:0,profile:0.28}
  ];
  const TOTAL=SECTOR_SECONDS*ROUTE.length;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const sectorIndex=t=>Math.min(ROUTE.length-1,Math.floor(t/SECTOR_SECONDS));
  const sectorOf=s=>ROUTE[sectorIndex(s.elapsed)];
  const tolerance=mode=>mode==='precision'?10:20;
  const create=(mode='classic')=>({
    mode:mode==='precision'?'precision':'classic',status:'ready',elapsed:0,effort:170,power:170,
    points:0,insideTime:0,streak:0,longest:0
  });
  const start=s=>{if(s.status==='ready')s.status='running';return s;};
  function newRound(s,mode){return start(create(mode||s.mode));}
  function setEffort(s,value){
    const n=Number(value);
    if(Number.isFinite(n))s.effort=clamp(Math.round(n/5)*5,MIN_EFFORT,MAX_EFFORT);
    return s;
  }
  function togglePause(s){
    if(s.status==='running')s.status='paused';
    else if(s.status==='paused')s.status='running';
    return s;
  }
  function advance(s,seconds){
    if(s.status!=='running'||!Number.isFinite(seconds)||seconds<=0)return s;
    let left=Math.min(seconds,TOTAL-s.elapsed);
    // Small steps keep the virtual response and points independent of frame rate.
    while(left>1e-8 && s.elapsed<TOTAL-1e-8){
      const ix=sectorIndex(s.elapsed+1e-8),sect=ROUTE[ix];
      const until=(ix+1)*SECTOR_SECONDS-s.elapsed;
      const dt=Math.min(left,0.05,until);
      if(dt<=1e-9){s.elapsed=(ix+1)*SECTOR_SECONDS;continue;}
      // Deliberately arcade physics: virtual terrain adds/subtracts fictional watts.
      const desired=clamp(s.effort+sect.load,0,MAX_POWER);
      s.power+= (desired-s.power)*(1-Math.exp(-dt/0.55));
      const error=Math.abs(s.power-sect.target), tol=tolerance(s.mode);
      if(error<=tol+1e-9){
        s.insideTime+=dt;
        s.streak+=dt;
        s.longest=Math.max(s.longest,s.streak);
        s.points+=dt*(70+30*(1-error/tol));
      }else s.streak=0;
      s.elapsed+=dt;left-=dt;
      // Snap exact sector boundaries to avoid floating-point timing drift.
      if(Math.abs(s.elapsed-(ix+1)*SECTOR_SECONDS)<1e-8)s.elapsed=(ix+1)*SECTOR_SECONDS;
    }
    if(s.elapsed>=TOTAL-1e-7){s.elapsed=TOTAL;s.status='finished';}
    return s;
  }
  function stats(s){
    const sect=sectorOf(s),error=s.power-sect.target;
    return {
      ix:sectorIndex(s.elapsed),target:sect.target,tol:tolerance(s.mode),
      load:sect.load,power:Math.round(s.power),remaining:Math.max(0,TOTAL-s.elapsed),
      sectorRemaining:Math.max(0,Math.min(TOTAL,(sectorIndex(s.elapsed)+1)*SECTOR_SECONDS)-s.elapsed),
      zone:Math.abs(error)<=tolerance(s.mode)?'in':error<0?'low':'high',
      score:Math.min(TOTAL*100,Math.floor(s.points+1e-7)),
      accuracy:s.elapsed?Math.min(100,Math.round(s.insideTime/s.elapsed*100)):0,
      longest:s.longest
    };
  }
  const dict={
    de:{start:'Runde starten',again:'Neue Runde',pause:'Pause',resume:'Weiterfahren',ready:'Bereit für die Runde?',readyDetail:'60 Sekunden · 6 virtuelle Sektoren. Starte, wenn du bereit bist.',paused:'Runde pausiert',pausedDetail:'Klicke auf Weiterfahren, um die Runde fortzusetzen.',finished:'Ziel erreicht!',finishedDetail:'Dein Rundenergebnis steht fest. Schaffst du eine bessere Runde?',in:'Im Zielbereich',low:'Etwas mehr Leistung',high:'Etwas weniger Leistung',next:'Nächster Sektor',last:'Letzter Sektor',virtual:'virtuelle Watt',max:'Maximalwert',best:'Bestwert dieser Sitzung',timeIn:'Zeit im Zielbereich'},
    en:{start:'Start round',again:'New round',pause:'Pause',resume:'Resume',ready:'Ready to ride?',readyDetail:'60 seconds · 6 virtual sectors. Start whenever you are ready.',paused:'Round paused',pausedDetail:'Select Resume to continue your round.',finished:'Finish line!',finishedDetail:'Your round is complete. Can you beat your score?',in:'In the target zone',low:'Increase power slightly',high:'Reduce power slightly',next:'Next sector',last:'Final sector',virtual:'virtual watts',max:'Maximum',best:'Best this session',timeIn:'Time in target zone'}
  };
  function mount(el){
    const lang=el.dataset.lang==='en'?'en':'de',t=dict[lang],locale=lang==='de'?'de-DE':'en-GB';
    const $=key=>el.querySelector('[data-pp="'+key+'"]');
    const all=key=>Array.from(el.querySelectorAll(key));
    const input=$('effort'),mode=$('mode'),canvas=$('route'),ctx=canvas.getContext('2d');
    const scene=root.PacePilotScene?.mount($('scene'),$('scene-fallback'));
    const listeners=[];let state=create(mode.value),bestByMode={classic:0,precision:0},frame=0,last=null,disposed=false,lastAnnouncement='',lastRenderKey='';
    const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts));};
    const set=(key,text)=>{const node=$(key);if(node&&node.textContent!==String(text))node.textContent=String(text);};
    const format=n=>n.toLocaleString(locale);
    const time=n=>{const secs=Math.ceil(Math.max(0,n));return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');};
    const pct=value=>(clamp(value,0,MAX_POWER)/MAX_POWER*100).toFixed(3)+'%';
    let routeSize={w:0,h:0,dpr:1};
    function drawRoute(){
      if(!ctx)return;
      const w=routeSize.w,h=routeSize.h;
      if(w<1||h<1)return;
      const margin=18,span=w-2*margin,base=h-28;
      // Plot the same smooth route elevation that drives the actual 3D road.
      const elevation=root.PacePilotScene?.courseElevation;
      const sampleCount=TOTAL*2;
      const heights=Array.from({length:sampleCount+1},(_,i)=>elevation?elevation(i*TOTAL/sampleCount):0);
      const minH=Math.min(...heights),rangeH=Math.max(1,Math.max(...heights)-minH);
      const points=heights.map((v,i)=>[margin+span*i/sampleCount,base-(h-54)*(.10+.80*(v-minH)/rangeH)]);
      ctx.clearRect(0,0,w,h);
      const gradient=ctx.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#1b303a');gradient.addColorStop(1,'#111a24');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      // Draw a route profile together with six sector boundaries.
      for(let i=0;i<ROUTE.length;i++){
        const x=margin+span*i/ROUTE.length,next=margin+span*(i+1)/ROUTE.length;
        if(i===sectorIndex(state.elapsed)){ctx.fillStyle='rgba(198,244,82,0.075)';ctx.fillRect(x,0,next-x,h);}
        ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,12);ctx.lineTo(x,h-16);ctx.stroke();
      }
      ctx.fillStyle='#192e36';
      ctx.beginPath();ctx.moveTo(points[0][0],h-16);points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.lineTo(points.at(-1)[0],h-16);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#425862';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      const f=clamp(state.elapsed/TOTAL,0,1)*sampleCount,ix=Math.min(sampleCount-1,Math.floor(f)),ratio=clamp(f-ix,0,1);
      const x=points[ix][0]+ratio*(points[ix+1][0]-points[ix][0]),y=points[ix][1]+ratio*(points[ix+1][1]-points[ix][1]);
      ctx.strokeStyle='#c6f452';ctx.lineWidth=3;
      ctx.beginPath();for(let i=0;i<=ix;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillStyle='#c6f452';ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.fill();
      ctx.strokeStyle='#111a24';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,2,0,2*Math.PI);ctx.fill();
      // Start/finish markers.
      ctx.strokeStyle='#c3d0d5';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(points.at(-1)[0],points.at(-1)[1]);ctx.lineTo(points.at(-1)[0],points.at(-1)[1]-17);ctx.stroke();
      ctx.fillStyle='#dadee0';ctx.fillRect(points.at(-1)[0]-13,points.at(-1)[1]-17,13,9);
      ctx.fillStyle='#334958';for(let i=0;i<3;i++)ctx.fillRect(points.at(-1)[0]-13+i*4,points.at(-1)[1]-17+(i%2)*4,4,4);
    }
    function resize(){
      const r=canvas.getBoundingClientRect(),dpr=Math.max(1,Math.min(2,root.devicePixelRatio||1));
      if(!r.width||!r.height)return;
      routeSize={w:r.width,h:r.height,dpr};
      canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
      if(ctx)ctx.setTransform(dpr,0,0,dpr,0,0);
      drawRoute();
    }
    function render(){
      const s=stats(state),run=state.status==='running',paused=state.status==='paused',finished=state.status==='finished',ready=state.status==='ready';
      set('clock',time(s.remaining));set('score',format(s.score));set('accuracy',format(s.accuracy)+'%');
      set('actual',format(s.power));set('target',format(s.target));set('zone-label',format(s.target-s.tol)+' – '+format(s.target+s.tol)+' W');
      set('effort-value',format(state.effort)+' W');set('sector-name',ROUTE[s.ix][lang]);
      const grade=Math.round((root.PacePilotScene?.gradeAt(state.elapsed)||0)*100);
      set('grade',(lang==='de'?'Virtuelle Steigung: ':'Virtual gradient: ')+(grade>0?'+':'')+format(grade)+' %');
      set('sector-count',(s.ix+1)+' / '+ROUTE.length);
      set('sector-seconds',time(s.sectorRemaining));set('load',(s.load>0?'+':'')+format(s.load)+' W');
      set('best',format(bestByMode[state.mode]));set('longest',s.longest.toLocaleString(locale,{maximumFractionDigits:1,minimumFractionDigits:1})+' s');
      const next=ROUTE[s.ix+1];set('next',next?t.next+': '+next[lang]+' · '+format(next.target)+' W':t.last);
      input.value=String(state.effort);
      $('zone-band').style.left=pct(s.target-s.tol);$('zone-band').style.width=pct(s.tol*2);
      $('needle').style.left=pct(s.power);
      $('gauge').setAttribute('aria-valuenow',s.power);$('gauge').setAttribute('aria-valuetext',format(s.power)+' W; '+t[s.zone]);
      $('progress').value=state.elapsed;
      $('progress').textContent=Math.round(state.elapsed/TOTAL*100)+'%';
      const badge=$('status');badge.dataset.zone=run?s.zone:state.status;
      set('status',run?t[s.zone]:t[state.status]);
      $('start').textContent=ready?t.start:t.again;
      $('start').disabled=run||paused;
      $('pause').disabled=ready||finished;
      $('pause').textContent=paused?t.resume:t.pause;
      input.disabled=!(run||ready);
      $('minus').disabled=input.disabled;$('plus').disabled=input.disabled;mode.disabled=run||paused;
      const overlay=$('overlay');overlay.hidden=run;
      if(!run){set('overlay-title',t[state.status]);set('overlay-detail',t[state.status+'Detail']);}
      const announce=state.status+'-'+s.ix+'-'+(run?s.zone:'');
      if(announce!==lastAnnouncement){
        lastAnnouncement=announce;
        set('announce',run?ROUTE[s.ix][lang]+'. '+t[s.zone]+'. '+format(s.target)+' W.':t[state.status]);
      }
      const key=s.ix+'-'+state.status;
      if(lastRenderKey!==key){lastRenderKey=key;all('[data-sector]').forEach((node,i)=>{
        node.classList.toggle('is-current',i===s.ix);node.classList.toggle('is-done',i<s.ix||finished);
        if(i===s.ix)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
      });}
      drawRoute();scene?.render(state);
    }
    function stopLoop(){if(frame)root.cancelAnimationFrame(frame);frame=0;last=null;}
    function loop(now){
      frame=0;if(disposed||state.status!=='running')return;
      if(last!==null)advance(state,Math.min((now-last)/1000,0.2));
      last=now;
      if(state.status==='finished')bestByMode[state.mode]=Math.max(bestByMode[state.mode],stats(state).score);
      render();if(state.status==='running')frame=root.requestAnimationFrame(loop);else stopLoop();
    }
    function ensureLoop(){if(state.status==='running'&&!frame){last=null;frame=root.requestAnimationFrame(loop);}}
    function adjust(step){if(state.status==='running'||state.status==='ready'){setEffort(state,state.effort+step);render();}}
    listen(input,'input',()=>{setEffort(state,input.value);render();});
    listen($('minus'),'click',()=>adjust(-10));listen($('plus'),'click',()=>adjust(10));
    listen($('start'),'click',()=>{stopLoop();state=state.status==='ready'?start(state):newRound(state,mode.value);render();el.focus({preventScroll:true});ensureLoop();});
    listen($('pause'),'click',()=>{togglePause(state);stopLoop();render();if(state.status==='running')el.focus({preventScroll:true});ensureLoop();});
    listen($('restart'),'click',()=>{stopLoop();state=create(mode.value);render();});
    listen(mode,'change',()=>{if(state.status==='ready'||state.status==='finished'){state=create(mode.value);render();}});
    listen(root.document,'keydown',e=>{
      if(!el.isConnected||e.altKey||e.ctrlKey||e.metaKey||!['running','paused','ready'].includes(state.status))return;
      const tag=e.target?.tagName?.toLowerCase();
      if(['input','select','textarea','button','a'].includes(tag)||e.target?.isContentEditable)return;
      if((state.status==='running'||state.status==='ready')&&['ArrowUp','ArrowRight','+','='].includes(e.key)){e.preventDefault();adjust(10);}
      else if((state.status==='running'||state.status==='ready')&&['ArrowDown','ArrowLeft','-'].includes(e.key)){e.preventDefault();adjust(-10);}
      else if(e.key===' '&&['running','paused'].includes(state.status)&&!e.repeat){e.preventDefault();togglePause(state);stopLoop();render();ensureLoop();}
    });
    listen(root.document,'visibilitychange',()=>{if(root.document.hidden&&state.status==='running'){togglePause(state);stopLoop();render();}});
    let observer;if(root.ResizeObserver){observer=new root.ResizeObserver(resize);observer.observe(canvas);}else listen(root,'resize',resize);
    resize();render();
    return {getState:()=>({...state}),dispose(){disposed=true;stopLoop();observer?.disconnect();scene?.dispose();listeners.forEach(f=>f());}};
  }
  const api={ROUTE,TOTAL,MAX_POWER,MIN_EFFORT,MAX_EFFORT,create,start,newRound,setEffort,togglePause,advance,stats,mount};
  if(typeof module!=='undefined'&&module.exports){api.scene=module.exports;module.exports=api;}
  if(root&&root.document){
    root.PacePilot=api;
    function auto(){root.document.querySelectorAll('[data-pace-pilot]').forEach(el=>{if(!el.dataset.ppMounted){el.dataset.ppMounted='1';mount(el);}});}
    if(!root.document.documentElement.hasAttribute('data-pp-preview')){
      if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',auto);else auto();
    }
  }
})(typeof window!=='undefined'?window:null);
