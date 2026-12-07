// A small, alpha-preserving mesh deforms the generated illustration in place.
// Coordinates are in artwork pixels normalized to a 750 × 250 reference.
const vertex = `
 precision highp float;
 attribute vec2 uv;
 varying mediump vec2 texcoord;
 uniform float seconds;
 const vec2 dimensions=vec2(750.,250.);
 float joint(vec2 p,vec2 center,vec2 radius){
   return 1.-smoothstep(0.,1.,length((p-center)/radius));
 }
 void main(){
   vec2 p=uv*dimensions;
   float t=seconds, wave=sin(t*12.7+.35)*smoothstep(0.,.22,t);
   float run=t*11.4;
   vec2 d=vec2(0.);
   // The raised mitt leads; the cuff follows with a much smaller arc.
   d+=vec2(12.*wave,-5.*wave)*joint(p,vec2(215.,29.),vec2(45.,35.));
   d+=vec2(4.*wave,-2.5*wave)*joint(p,vec2(196.,54.),vec2(33.,31.));
   d+=vec2(0.,1.5*sin(t*13.))*joint(p,vec2(151.,72.),vec2(55.,58.));
   // Near reindeer: opposite-phase front and rear strides, fixed shoulders.
   d+=vec2(23.*sin(run),10.*cos(run))*joint(p,vec2(487.,174.),vec2(62.,43.));
   d+=vec2(17.*sin(run+.55),9.*cos(run+.55))*joint(p,vec2(507.,167.),vec2(42.,35.));
   d+=vec2(20.*sin(run+3.14),9.*cos(run+3.14))*joint(p,vec2(358.,185.),vec2(60.,52.));
   d+=vec2(13.*sin(run+3.6),7.*cos(run+3.6))*joint(p,vec2(348.,195.),vec2(38.,37.));
   // Lead reindeer reaches a fraction of a stride earlier.
   float lead=run+1.33;
   d+=vec2(12.*sin(lead),11.*cos(lead))*joint(p,vec2(718.,153.),vec2(49.,55.));
   d+=vec2(22.*sin(lead+3.14),11.*cos(lead+3.14))*joint(p,vec2(577.,161.),vec2(71.,58.));
   d+=vec2(2.6*sin(run+.4),3.4*cos(run))*joint(p,vec2(520.,72.),vec2(57.,62.));
   d+=vec2(2.8*sin(lead),3.8*cos(lead))*joint(p,vec2(688.,60.),vec2(60.,65.));
   d.y+=sin(t*4.7)*1.6*joint(p,vec2(140.,165.),vec2(250.,100.));
   vec2 motion=(p+d)/dimensions;
   gl_Position=vec4(motion.x*2.-1.,1.-motion.y*2.,0.,1.);
   texcoord=uv;
 }`;
const fragment = `
 precision mediump float;
 uniform sampler2D pixels;
 varying mediump vec2 texcoord;
 void main(){gl_FragColor=texture2D(pixels,texcoord);}
`;
function loadShader(gl,type,source){
 const sh=gl.createShader(type);
 gl.shaderSource(sh,source);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);return null;}
 return sh;
}
function buildRenderer(flight,picture){
 const off=document.createElement('canvas');off.width=960;off.height=320;
 const gl=off.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 const vs=loadShader(gl,gl.VERTEX_SHADER,vertex),fs=loadShader(gl,gl.FRAGMENT_SHADER,fragment);
 if(!vs||!fs)return null;
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 const points=[],indices=[];
 const cols=72,rows=34;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)points.push(i/cols,j/rows);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=j*(cols+1)+i,b=a+cols+1;
  indices.push(a,b,a+1,a+1,b,b+1);
 }
 const vbo=gl.createBuffer(),ebo=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
 const uv=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ebo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,picture);
 gl.viewport(0,0,off.width,off.height);gl.clearColor(0,0,0,0);
 const clock=gl.getUniformLocation(program,'seconds');
 const views=Array.from(flight.querySelectorAll('.gg-santa-puppet'),canvas=>{
  canvas.width=off.width;canvas.height=off.height;
  return canvas.getContext('2d');
 });
 if(views.some(x=>!x)||views.length!==2)return null;
 let lost=false;
 off.addEventListener('webglcontextlost',()=>{lost=true;flight.removeAttribute('data-santa-rig');});
 return seconds=>{
  if(lost||gl.isContextLost())return false;
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(clock,seconds);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  for(const [i,view] of views.entries()){
   if(i===0&&seconds>=2.62||i===1&&seconds<2.06)continue;
   view.clearRect(0,0,off.width,off.height);view.drawImage(off,0,0);
  }
  return true;
 };
}
// Canvas fallback for phones and browsers without WebGL. Sample only the affected pixels.
function buildCanvasRenderer(flight,picture){
 const sprite=document.createElement('canvas'),w=540,h=180;
 sprite.width=w;sprite.height=h;
 const layer=sprite.getContext('2d',{willReadFrequently:true});
 if(!layer)return null;
 layer.drawImage(picture,0,0,w,h);
 const original=layer.getImageData(0,0,w,h), pixels=original.data, frame=layer.createImageData(w,h);
 frame.data.set(pixels);
 const views=Array.from(flight.querySelectorAll('.gg-santa-puppet'),canvas=>{
  canvas.width=w;canvas.height=h;return canvas.getContext('2d');
 });
 if(views.length!==2||views.some(v=>!v))return null;
 const joints=[
  [215,29,48,37,12,5,0,-Math.PI/2,0], [196,54,35,32,4,2.5,0,-Math.PI/2,0],
  [484,177,70,50,23,11,0,0,1], [356,184,72,53,20,9,Math.PI,Math.PI,1],
  [709,151,58,54,12,11,1.33,1.33,1], [578,164,72,59,22,11,4.47,4.47,1],
  [518,73,58,66,2.6,3.4,.4,0,1], [684,61,61,65,2.8,3.8,1.33,1.33,1],
 ];
 const active=[];
 const toArtwork=750/w;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const weights=[];
  for(const [j,k] of joints.entries()){
   const r=Math.hypot((x*toArtwork-k[0])/k[2],(y*toArtwork-k[1])/k[3]);
   if(r<1)weights.push([j,(1-r*r*(3-2*r))/toArtwork]);
  }
  if(weights.length)active.push([x,y,4*(y*w+x),weights]);
 }
 return t=>{
  const out=frame.data,waveStart=Math.min(1,t/.24),clock=[t*12.7+.35,t*11.4];
  const signals=joints.map(j=>[(j[6]===undefined?0:Math.sin(clock[j[8]]+j[6])*j[4])*(j[8]===0?waveStart:1),Math.cos(clock[j[8]]+j[7])*j[5]*(j[8]===0?waveStart:1)]);
  for(const [x,y,i,weights] of active){
   let u=x,v=y;
   for(const [j,f] of weights){u-=signals[j][0]*f;v-=signals[j][1]*f;}
   if(u<0||v<0||u>=w-1||v>=h-1){out[i]=out[i+1]=out[i+2]=out[i+3]=0;continue;}
   const sx=u|0,sy=v|0,dx=u-sx,dy=v-sy,o=(sy*w+sx)*4,p=o+w*4;
   for(let c=0;c<4;c++){
    const h0=pixels[o+c]+dx*(pixels[o+c+4]-pixels[o+c]);
    const h1=pixels[p+c]+dx*(pixels[p+c+4]-pixels[p+c]);
    out[i+c]=h0+dy*(h1-h0);
   }
  }
  layer.putImageData(frame,0,0);
  for(const [i,view] of views.entries()){
   if(i===0&&t>=2.62||i===1&&t<2.06)continue;
   view.clearRect(0,0,w,h);view.drawImage(sprite,0,0);
  }
  return true;
 };
}
export function createSantaMotion(flight){
 let animation=0,epoch=0,renderer=null;
 const picture=flight.querySelector('.gg-santa-still');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function stop(){epoch++;cancelAnimationFrame(animation);flight.removeAttribute('data-santa-rig');}
 async function start(){
  stop();const id=epoch,opened=performance.now();
  if(reduced.matches||!picture)return;
  try{
   await picture.decode();
   if(id!==epoch||flight.hidden)return;
   if(!renderer){
    try{renderer=buildRenderer(flight,picture);}catch{}
    renderer ||= buildCanvasRenderer(flight,picture);
   }
   if(!renderer)return;
   let drawn=-Infinity;
   const frame=now=>{
    if(id!==epoch||flight.hidden||reduced.matches){stop();return;}
    if(now-drawn>=31){
     if(!renderer((now-opened)/1000)){renderer=buildCanvasRenderer(flight,picture);if(!renderer){stop();return;}}
     drawn=now;flight.dataset.santaRig='animated';
    }
    animation=requestAnimationFrame(frame);
   };
   animation=requestAnimationFrame(frame);
  }catch{if(id===epoch)stop();}
 }
 return {start,stop};
}
