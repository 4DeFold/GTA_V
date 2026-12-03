import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export class Player {
  body: RAPIER.RigidBody; collider: RAPIER.Collider; controller: RAPIER.KinematicCharacterController; mesh: THREE.Group; velocityY=0; grounded=false; private motion={x:0,y:0,z:0}; private nextPosition={x:0,y:0,z:0}; private armL=new THREE.Group();private armR=new THREE.Group();private legL=new THREE.Group();private legR=new THREE.Group();private torso=new THREE.Group();private phase=0;
  constructor(public world:RAPIER.World, scene:THREE.Scene){
    this.body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(6,1,8));
    this.collider=world.createCollider(RAPIER.ColliderDesc.capsule(.5,.4),this.body);
    this.controller=world.createCharacterController(.04);this.controller.enableAutostep(.35,.2,true);this.controller.enableSnapToGround(.2);
    this.mesh=new THREE.Group();
    const jacket=new THREE.MeshStandardMaterial({color:0xcc7d47,roughness:.85}),trousers=new THREE.MeshStandardMaterial({color:0x334c53,roughness:.9}),skin=new THREE.MeshStandardMaterial({color:0xd8ad8d,roughness:.9}),shoes=new THREE.MeshStandardMaterial({color:0x282f30,roughness:.85}),hair=new THREE.MeshStandardMaterial({color:0x3d3730,roughness:.95});
    const part=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=false;parent.add(mesh)};
    this.mesh.add(this.torso);part(this.torso,new THREE.BoxGeometry(.55,.64,.3),jacket,0,.12,0);part(this.torso,new THREE.BoxGeometry(.32,.06,.31),trousers,0,-.18,0);
    part(this.torso,new THREE.SphereGeometry(.245,10,7),skin,0,.66,0);part(this.torso,new THREE.BoxGeometry(.35,.1,.35),hair,0,.81,-.025);
    const armGeo=new THREE.CapsuleGeometry(.105,.32,4,8),legGeo=new THREE.CapsuleGeometry(.13,.38,4,8),shoeGeo=new THREE.BoxGeometry(.23,.12,.34),handGeo=new THREE.SphereGeometry(.1,8,6);
    this.armL.position.set(-.34,.39,0);this.armR.position.set(.34,.39,0);this.torso.add(this.armL,this.armR);for(const arm of [this.armL,this.armR]){part(arm,armGeo,jacket,0,-.25,0);part(arm,handGeo,skin,0,-.5,0)}
    this.legL.position.set(-.175,-.2,0);this.legR.position.set(.175,-.2,0);this.mesh.add(this.legL,this.legR);for(const leg of [this.legL,this.legR]){part(leg,legGeo,trousers,0,-.31,0);part(leg,shoeGeo,shoes,0,-.63,.06)}
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d')!;const gradient=ctx.createRadialGradient(32,32,1,32,32,30);gradient.addColorStop(0,'rgba(10,14,12,.42)');gradient.addColorStop(1,'rgba(10,14,12,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const texture=new THREE.CanvasTexture(canvas);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.6}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.91;shadow.renderOrder=1;this.mesh.add(shadow);scene.add(this.mesh);
  }
  update(dt:number,keys:Set<string>,yaw:number,active:boolean){
    if(!active){this.mesh.visible=false;return;} this.mesh.visible=true;
    let x=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));const len=Math.hypot(x,z);if(len){x/=len;z/=len}
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?8:4.5;const vx=(x*Math.cos(yaw)+z*Math.sin(yaw))*speed, vz=(-x*Math.sin(yaw)+z*Math.cos(yaw))*speed;
    if(this.grounded && this.velocityY<0)this.velocityY=-1; if(this.grounded&&keys.has('Space')){this.velocityY=6.8;this.grounded=false;keys.delete('Space')} this.velocityY=Math.max(this.velocityY-20*dt,-30);
    this.motion.x=vx*dt;this.motion.y=this.velocityY*dt;this.motion.z=vz*dt;this.controller.computeColliderMovement(this.collider,this.motion);const move=this.controller.computedMovement(), p=this.body.translation();this.grounded=this.controller.computedGrounded();this.nextPosition.x=p.x+move.x;this.nextPosition.y=p.y+move.y;this.nextPosition.z=p.z+move.z;this.body.setNextKinematicTranslation(this.nextPosition);if(this.velocityY>0&&move.y<this.velocityY*dt*.5)this.velocityY=0;
    this.mesh.position.set(p.x+move.x,p.y+move.y,p.z+move.z);if(len)this.mesh.rotation.y=Math.atan2(vx,vz);
    const moving=len>0, running=speed>5;this.phase+=dt*(moving?(running?11:7):2);const stride=moving?Math.sin(this.phase)*(running?.72:.48):0;this.legL.rotation.x=stride;this.legR.rotation.x=-stride;this.armL.rotation.x=-stride*.8;this.armR.rotation.x=stride*.8;this.torso.rotation.x=moving&&running?.16:0;this.torso.rotation.z=Math.sin(this.phase)*(moving?.025:.012);this.torso.position.y=moving?Math.abs(Math.sin(this.phase))*.035:Math.sin(this.phase)*.015;
  }
}
