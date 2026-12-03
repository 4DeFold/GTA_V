import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export type World = { scene: THREE.Scene; physics: RAPIER.World; sun: THREE.DirectionalLight; ambient: THREE.HemisphereLight; lamps: {x:number,z:number}[]; glow: THREE.MeshStandardMaterial; windows: THREE.MeshStandardMaterial; ao: THREE.InstancedMesh };
export function createWorld(): World {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xb7a99c); scene.fog = new THREE.Fog(0xb7a99c, 115, 280);
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const ambient = new THREE.HemisphereLight(0xc9dded,0x64534b,1.35); scene.add(ambient);
  const sun=new THREE.DirectionalLight(0xffd3a0,2.5); sun.position.set(-65,95,35); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:1,far:250}); sun.shadow.normalBias=.02; sun.shadow.bias=-.0005; sun.shadow.radius=2; scene.add(sun); scene.add(sun.target);
  const mat=(color:THREE.ColorRepresentation,roughness=0.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const asphalt=mat(0x41484a), sidewalk=mat(0xa99e8f), curb=mat(0xc7bdb0), white=mat(0xe0d8be), dark=mat(0x27343a,.55,.4), glass=mat(0x526c75,.25,.65);
  const atlasCanvas=document.createElement('canvas');atlasCanvas.width=2048;atlasCanvas.height=2048;const ac=atlasCanvas.getContext('2d')!;const palette=['#b9a798','#94a4a1','#c6b6a3','#a18f83','#c5c0af','#7f9392','#b5a18e','#acb0a5'];
  for(let tile=0;tile<8;tile++){const ox=(tile%4)*512,oy=Math.floor(tile/4)*1024;ac.fillStyle=palette[tile];ac.fillRect(ox,oy,512,1024);ac.fillStyle='rgba(50,45,40,.15)';for(let line=0;line<1024;line+=128)ac.fillRect(ox,oy+line,512,5);for(let row=0;row<7;row++)for(let col=0;col<4;col++){const x=ox+24+col*122,y=oy+25+row*140;ac.fillStyle='rgba(36,48,49,.36)';ac.fillRect(x-6,y-6,98,114);ac.fillStyle=tile%2?'#6d888a':'#657c80';ac.fillRect(x,y,86,102);ac.fillStyle='rgba(211,222,213,.45)';ac.fillRect(x+41,y,4,102);ac.fillRect(x,y+50,86,4);if((row+col+tile)%5===0){ac.fillStyle='#82786c';ac.fillRect(x-7,y+102,100,9)}}}
  const atlas=new THREE.CanvasTexture(atlasCanvas);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=2;const facade=new THREE.MeshStandardMaterial({map:atlas,roughness:.86,metalness:.02});const windowsMat=new THREE.MeshStandardMaterial({color:0x627e82,roughness:.25,metalness:.5,emissive:0xffa953,emissiveIntensity:0});
  type BoxPart={x:number,y:number,z:number,sx:number,sy:number,sz:number};type BoxGroup={material:THREE.Material;atlasIndex:number;cast:boolean;parts:BoxPart[]};const boxGroups:BoxGroup[]=[];
  function box(x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material,solid=false,atlasIndex=-1){let group=boxGroups.find(g=>g.material===m&&g.atlasIndex===atlasIndex&&g.cast===(sy>1));if(!group){group={material:m,atlasIndex,cast:sy>1,parts:[]};boxGroups.push(group)}group.parts.push({x,y,z,sx,sy,sz});if(solid){const b=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,y,z));physics.createCollider(RAPIER.ColliderDesc.cuboid(sx/2,sy/2,sz/2),b)}}
  box(0,-.25,0,400,.5,400,asphalt,true);
  // Invisible boundary walls stop both the car and player before the ground ends.
  for(const [x,z,sx,sz] of [[-195,0,1,390],[195,0,1,390],[0,-195,390,1],[0,195,390,1]]) {
    const body=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,10,z));
    physics.createCollider(RAPIER.ColliderDesc.cuboid(sx/2,10,sz/2),body);
  }
  // Two broad intersecting streets, with raised walkable blocks and perimeter curbs.
  for(const x of [-53,53]) for(const z of [-53,53]) {box(x,.12,z,82,.24,82,sidewalk,true);}
  const curbParts: {x:number,z:number,sx:number,sz:number}[]=[];
  for(const x of [-53,53]) for(const z of [-53,53]) {for(const dx of [-41,41])curbParts.push({x:x+dx,z,sx:.35,sz:82});for(const dz of [-41,41])curbParts.push({x,z:z+dz,sx:82,sz:.35});}
  const inst=(geo:THREE.BufferGeometry,m:THREE.Material, transforms: {x:number,y:number,z:number,sx?:number,sy?:number,sz?:number}[])=>{const mesh=new THREE.InstancedMesh(geo,m,transforms.length);const o=new THREE.Object3D();transforms.forEach((t,i)=>{o.position.set(t.x,t.y,t.z);o.scale.set(t.sx??1,t.sy??1,t.sz??1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;};
  inst(new THREE.BoxGeometry(1,1,1),curb,curbParts.map(c=>({x:c.x,y:.2,z:c.z,sx:c.sx,sy:.4,sz:c.sz})));
  const markings:{x:number,y:number,z:number,sx:number,sy:number,sz:number}[]=[];
  for(let i=-95;i<100;i+=12){markings.push({x:0,y:.015,z:i,sx:.18,sy:.025,sz:6},{x:i,y:.015,z:0,sx:6,sy:.025,sz:.18})}
  for(const side of [-1,1])for(let i=-4;i<=4;i++){markings.push({x:i*1.45,y:.025,z:side*15,sx:.75,sy:.03,sz:3},{x:side*15,y:.025,z:i*1.45,sx:3,sy:.03,sz:.75})}
  inst(new THREE.BoxGeometry(1,1,1),white,markings);
  // Buildings are intentionally varied but built from simple PBR forms.
  const buildings=[[-72,-69,26,25,20],[-40,-70,27,36,23],[-70,-36,23,19,23],[-37,-38,25,28,25],[38,-69,25,27,22],[70,-70,25,40,22],[39,-36,24,18,24],[70,-37,24,29,22],[-70,39,25,31,23],[-39,69,25,21,23],[-70,70,24,17,22],[39,40,25,29,23],[70,39,24,20,23],[39,70,24,19,22],[70,70,25,33,22]];
  const facades=[facade,facade,facade,facade,facade];
  const windows: {x:number,y:number,z:number,sx:number,sy:number,sz:number}[]=[];
  buildings.forEach(([x,z,sx,sy,sz],i)=>{box(x,sy/2+.24,z,sx,sy,sz,facade,true,i%8);box(x,sy+.5,z,sx+1,.55,sz+1,dark); if(i%3===0)box(x,sy+1.2,z,sx*.55,1.5,sz*.6,facades[i%5]);
    for(let yy=3;yy<sy-1;yy+=4.2)for(let xx=-sx/2+2;xx<sx/2-1;xx+=3.8){windows.push({x:x+xx,y:yy,z:z+sz/2+.025,sx:2.3,sy:2.2,sz:.08},{x:x+xx,y:yy,z:z-sz/2-.025,sx:2.3,sy:2.2,sz:.08})}
    for(let yy=3;yy<sy-1;yy+=4.2)for(let zz=-sz/2+2;zz<sz/2-1;zz+=3.8){windows.push({x:x+sx/2+.025,y:yy,z:z+zz,sx:.08,sy:2.2,sz:2.3},{x:x-sx/2-.025,y:yy,z:z+zz,sx:.08,sy:2.2,sz:2.3})}
  });
  inst(new THREE.BoxGeometry(1,1,1),windowsMat,windows);
  // Shopfronts, doors, canopies and roof equipment share instanced geometry.
  inst(new THREE.BoxGeometry(1,1,1),glass,buildings.map(([x,z,sx,_sy,sz])=>({x,y:1.75,z:z+sz/2+.06,sx:sx*.65,sy:2.6,sz:.1})));
  inst(new THREE.BoxGeometry(1,1,1),dark,buildings.map(([x,z,_sx,_sy,sz])=>({x,y:1.65,z:z+sz/2+.13,sx:1.6,sy:2.8,sz:.12})));
  inst(new THREE.BoxGeometry(1,1,1),dark,buildings.map(([x,z,sx,_sy,sz])=>({x,y:3.15,z:z+sz/2+.65,sx:sx*.75,sy:.18,sz:1.3})));
  inst(new THREE.BoxGeometry(1,1,1),curb,buildings.map(([x,z,_sx,sy])=>({x:x+3,y:sy+1.1,z,sx:3,sy:1.3,sz:2})));
  inst(new THREE.CylinderGeometry(.06,.08,3,6),dark,buildings.filter((_,i)=>i%3===0).map(([x,z,_sx,sy])=>({x:x-4,y:sy+1.8,z:z-3})));
  const lamps:{x:number,z:number}[]=[]; for(let i=-90;i<=90;i+=22)for(const s of [-1,1]) {lamps.push({x:s*13.5,z:i});lamps.push({x:i,z:s*13.5})}
  inst(new THREE.CylinderGeometry(.12,.17,7,8),dark,lamps.map(p=>({x:p.x,y:3.5+(Math.abs(p.x)>12&&Math.abs(p.z)>12?.24:0),z:p.z}))); inst(new THREE.BoxGeometry(1,1,1),dark,lamps.map(p=>({x:p.x,y:7.15,z:p.z,sx:1.5,sy:.15,sz:.3})));
  const glow=new THREE.MeshStandardMaterial({color:0xffd697,emissive:0xffa83d,emissiveIntensity:3,roughness:.4});inst(new THREE.SphereGeometry(.3,8,6),glow,lamps.map(p=>({x:p.x+.55,y:7.05,z:p.z})));
  const trees:{x:number,z:number}[]=[];for(let i=-85;i<=85;i+=18) for(const s of [-1,1]){if(Math.abs(i)<20)continue;trees.push({x:s*19,z:i});trees.push({x:i,z:s*19})}
  inst(new THREE.CylinderGeometry(.23,.35,4,7),mat(0x716050),trees.map(p=>({x:p.x,y:2.2,z:p.z})));inst(new THREE.IcosahedronGeometry(2.5,1),mat(0x607365),trees.map(p=>({x:p.x,y:5,z:p.z,sy:1.2})));
  for(const p of trees){const b=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x,2,p.z));physics.createCollider(RAPIER.ColliderDesc.cylinder(2,.34),b)}
  const binMaterial=mat(0x56665b,.6,.3),signMaterial=mat(0x547d85);for(const x of [-1,1]) for(const z of [-1,1]) {box(x*22,1,z*22,1.6,1.5,1.2,binMaterial,true);box(x*26,1.8,z*17,.12,3.2,.12,dark);box(x*26,3,z*17,1.2,.8,.12,signMaterial);}
  // Street furniture uses a small set of instanced geometries and shared materials.
  const bins:{x:number,y:number,z:number,sx:number,sy:number,sz:number}[]=[],benches:typeof bins=[],hydrants:typeof bins=[],signs:typeof bins=[],posts:typeof bins=[],rails:typeof bins=[],manholes:typeof bins=[];
  for(let n=-72;n<=72;n+=24)for(const side of [-1,1]){
    bins.push({x:side*21,y:.7,z:n,sx:.7,sy:1,sz:.7});benches.push({x:side*22,y:.7,z:n+6,sx:2.1,sy:.16,sz:.8});
    hydrants.push({x:side*14.5,y:.6,z:n+10,sx:.5,sy:1,sz:.5});
    posts.push({x:n+4,y:1.4,z:side*14,sx:.12,sy:2.8,sz:.12});signs.push({x:n+4,y:2.4,z:side*14,sx:.9,sy:.7,sz:.09});
    rails.push({x:side*12.4,y:.65,z:n+14,sx:.12,sy:1.3,sz:3});
    manholes.push({x:side*5,y:.035,z:n,sx:1,sy:.04,sz:1});
  }
  // Keep furniture and its footprint at least three metres from the default spawn.
  for(const parts of [bins,benches,hydrants,signs,posts,rails])for(let i=parts.length-1;i>=0;i--){const p=parts[i];const dx=Math.max(0,Math.abs(p.x-6)-p.sx/2),dz=Math.max(0,Math.abs(p.z-8)-p.sz/2);const cameraDx=Math.max(0,Math.abs(p.x-6)-p.sx/2),cameraDz=Math.max(0,Math.abs(p.z-(8+Math.cos(.25)*8))-p.sz/2);if(dx*dx+dz*dz<9||cameraDx*cameraDx+cameraDz*cameraDz<16)parts.splice(i,1)}
  inst(new THREE.BoxGeometry(1,1,1),mat(0x5a6d64,.75,.3),bins);inst(new THREE.BoxGeometry(1,1,1),mat(0x87674d),benches);
  inst(new THREE.CylinderGeometry(.5,.5,1,8),mat(0xb44c38,.6,.4),hydrants);inst(new THREE.BoxGeometry(1,1,1),dark,posts);const signMesh=inst(new THREE.BoxGeometry(1,1,1),mat(0xffffff,.6,.2),signs);const signColor=new THREE.Color();for(let i=0;i<signs.length;i++)signMesh.setColorAt(i,signColor.setHex([0x5e8790,0xc75e4c,0xd6c68c,0x84a181][i%4]));
  inst(new THREE.BoxGeometry(1,1,1),dark,rails);inst(new THREE.CylinderGeometry(.5,.5,1,12),mat(0x252e2e,.7,.5),manholes);
  for(const group of boxGroups){const geometry=new THREE.BoxGeometry(1,1,1);if(group.atlasIndex>=0){const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+group.atlasIndex%4)/4,(uv.getY(i)+Math.floor(group.atlasIndex/4))/2);uv.needsUpdate=true}const mesh=inst(geometry,group.material,group.parts);mesh.castShadow=group.cast;}
  const aoCanvas=document.createElement('canvas');aoCanvas.width=64;aoCanvas.height=64;const aoCtx=aoCanvas.getContext('2d')!;const aoGrad=aoCtx.createRadialGradient(32,32,0,32,32,31);aoGrad.addColorStop(0,'rgba(20,25,22,.5)');aoGrad.addColorStop(1,'rgba(20,25,22,0)');aoCtx.fillStyle=aoGrad;aoCtx.fillRect(0,0,64,64);const aoMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(aoCanvas),transparent:true,depthWrite:false,opacity:.42,side:THREE.DoubleSide});const ao=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),aoMat,trees.length);const dummy=new THREE.Object3D();let index=0;for(const tree of trees){dummy.position.set(tree.x,.255,tree.z);dummy.rotation.x=-Math.PI/2;dummy.scale.set(2,2,1);dummy.updateMatrix();ao.setMatrixAt(index++,dummy.matrix)}ao.frustumCulled=false;scene.add(ao);
  return {scene,physics,sun,ambient,lamps,glow,windows:windowsMat,ao};
}
