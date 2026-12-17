import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// All geometry uses the same 700 × 650 design space as the orbital paths.
export function makeModels(canvas, fallback, context){
  const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true, powerPreference:'low-power'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(29,700/650,1,3000);
  camera.position.z=325/Math.tan(29*Math.PI/360);
  scene.add(new T.HemisphereLight(0xc8dbff,0x35449e,1.56));
  function light(color,brightness,x,y,z){
    const l=new T.DirectionalLight(color,brightness);
    l.position.set(x,y,z);
    scene.add(l);
  }
  light(0xffffff,2.1,-3,6,6);
  light(0x7d74ff,3.8,5,-2,1);
  light(0x60baff,3.8,-1,2,-3);
  const items=[];
  function item(x,y,r,rotation){
    const group=new T.Group();
    scene.add(group);
    items.push({group,x,y,r,rotation,phase:items.length*1.6,spin:null});
    return group;
  }
  const enamel=(color,gloss=65,spec=0x50557e)=>new T.MeshPhongMaterial({color,specular:spec,shininess:gloss});
  const frost=new T.MeshPhongMaterial({color:0xf9fcff,specular:0xffffff,emissive:0x787da0,shininess:40});
  const add=(parent,geometry,mat,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(geometry,mat);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  function face(shape,depth,bevel,segments=5){
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:segments,curveSegments:32});
  }
  const disc=item(107,162,63,[.12,.42,.18]);
  const circle=new T.Shape();
  circle.absarc(0,0,49,0,Math.PI*2);
  const discFace=face(circle,14,6);
  const position=discFace.attributes.position;
  const colors=[];
  for(let i=0;i<position.count;i++){
    const up=T.MathUtils.clamp((position.getY(i)+53)/108,0,1);
    const c=new T.Color(0x0955e0).lerp(new T.Color(0x26b6fc),up);
    colors.push(c.r,c.g,c.b);
  }
  discFace.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const blue=enamel(0xffffff,55,0x6bb4e1);blue.vertexColors=true;
  add(disc,discFace,blue,0,0,-10);
  add(disc,new T.TorusGeometry(50.7,1.4,8,66),enamel(0x68ceff),0,0,9.3);
  const plane=new T.Shape();
  plane.moveTo(-31,5);
  plane.bezierCurveTo(-35,3.5,-35,1,-31,-.5);
  plane.lineTo(-16,-5.7);
  plane.lineTo(15,13);
  plane.quadraticCurveTo(19,15,16,11.8);
  plane.lineTo(-8,-9.6);
  plane.quadraticCurveTo(-11,-13,-7,-15.6);
  plane.lineTo(14,-30);
  plane.quadraticCurveTo(20,-34,21,-27);
  plane.lineTo(30,24);
  plane.quadraticCurveTo(31,30,25,28);
  plane.closePath();
  add(disc,face(plane,3,1.1),frost,0,0,11);
  const key=item(608,194,70,[-.1,-.38,-.2]);
  const keymat=enamel(0x242585,50,0x8592ff);
  add(key,new RoundedBoxGeometry(113,100,35,6,17),keymat);
  const bezel=enamel(0x7a8efb,45,0x8986d1);
  add(key,new RoundedBoxGeometry(105,92,25,5,12),bezel,0,0,8);
  add(key,new RoundedBoxGeometry(102,89,22,6,11),enamel(0x3e46cd,70,0xb6bfff),0,0,10.6);
  function stroke(coordinates,radius){
    const points=coordinates.map(([x,y])=>new T.Vector3(x,y,23));
    points.forEach((v,i)=>{
      add(key,new T.SphereGeometry(radius,16,10),frost,v.x,v.y,v.z);
      if(i){
        const line=new T.LineCurve3(points[i-1],v);
        add(key,new T.TubeGeometry(line,1,radius,12,false),frost);
      }
    });
  }
  stroke([[-23,13],[-36,0],[-23,-13]],4.1);
  stroke([[23,13],[36,0],[23,-13]],4.1);
  stroke([[7,21],[-7,-21]],4);
  const cube=item(610,498,52,[.46,-.57,-.39]);
  const crystal=enamel(0x1659f6,45,0x69beff);
  add(cube,new RoundedBoxGeometry(62,62,62,6,9),crystal);
  const core=enamel(0x5888ff,80,0xa7eeff);
  core.transparent=true;core.opacity=.42;core.depthWrite=false;
  add(cube,new RoundedBoxGeometry(70,70,70,5,11),core);
  const marble=enamel(0x425af5,25,0xfafdff);
  add(item(141,542,26,[-.3,0,.4]),new T.SphereGeometry(16,28,20),marble);
  add(item(494,55,18,[0,.2,.3]),new T.SphereGeometry(10,24,16),marble);
  add(item(33,277,16,[0,.2,.3]),new T.SphereGeometry(6.6,20,16),marble);
  function resize(){
    const dpr=Math.min(devicePixelRatio||1,1.8);
    renderer.setSize(Math.round(canvas.clientWidth*dpr),Math.round(canvas.clientHeight*dpr),false);
  }
  resize();
  let active=true;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;fallback.hidden=false});
  canvas.addEventListener('webglcontextrestored',()=>{active=true;resize();render(performance.now(),0,0,false)});
  function render(now,x,y,still){
    if(!active)return;
    const sec=still?0:now*.001;
    for(const entry of items){
      const {group,rotation,phase}=entry;
      const t=sec*1.1+phase;
      const tilt=still?0:Math.sin(t);
      const swing=still?0:Math.cos(t*.8);
      let spin=0;
      if(entry.spin!==null && !still){
        const p=Math.min(1,(now-entry.spin)/1030);
        spin=(1-(1-p)**3)*Math.PI*2;
        if(p===1)entry.spin=null;
      }
      group.position.set(entry.x-350+12*x+swing*5,325-entry.y-14*y+tilt*10,8*swing);
      group.rotation.set(rotation[0]+y*.26+tilt*.1,rotation[1]+x*.33+swing*.17+spin,rotation[2]+tilt*.095);
    }
    renderer.render(scene,camera);
    fallback.hidden=true;
  }
  function hit(event,spin=false){
    const rect=canvas.getBoundingClientRect();
    const x=(event.clientX-rect.left)*700/rect.width-350,y=325-(event.clientY-rect.top)*650/rect.height;
    const picked=items.find(i=>Math.hypot(x-i.group.position.x,y-i.group.position.y)<i.r);
    canvas.style.cursor=picked?'pointer':'';
    if(picked&&spin)picked.spin=performance.now();
  }
  return {render,resize,hit};
}
