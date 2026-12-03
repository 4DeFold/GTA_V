import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export class Player {
  body: RAPIER.RigidBody; collider: RAPIER.Collider; controller: RAPIER.KinematicCharacterController; mesh: THREE.Group; velocityY=0; grounded=false; private motion={x:0,y:0,z:0}; private nextPosition={x:0,y:0,z:0};
  constructor(public world:RAPIER.World, scene:THREE.Scene){
    this.body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(6,1,8));
    this.collider=world.createCollider(RAPIER.ColliderDesc.capsule(.5,.4),this.body);
    this.controller=world.createCharacterController(.04);this.controller.enableAutostep(.35,.2,true);this.controller.enableSnapToGround(.2);
    this.mesh=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.4,1,5,10),new THREE.MeshStandardMaterial({color:0xe9a65e,roughness:.75,metalness:.05}));body.castShadow=true;this.mesh.add(body);const band=new THREE.Mesh(new THREE.CylinderGeometry(.405,.405,.16,10),new THREE.MeshStandardMaterial({color:0x263b40,roughness:.8}));band.position.y=.15;this.mesh.add(band);scene.add(this.mesh);
  }
  update(dt:number,keys:Set<string>,yaw:number,active:boolean){
    if(!active){this.mesh.visible=false;return;} this.mesh.visible=true;
    let x=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));const len=Math.hypot(x,z);if(len){x/=len;z/=len}
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?8:4.5;const vx=(x*Math.cos(yaw)+z*Math.sin(yaw))*speed, vz=(-x*Math.sin(yaw)+z*Math.cos(yaw))*speed;
    if(this.grounded && this.velocityY<0)this.velocityY=-1; if(this.grounded&&keys.has('Space')){this.velocityY=6.8;this.grounded=false;keys.delete('Space')} this.velocityY=Math.max(this.velocityY-20*dt,-30);
    this.motion.x=vx*dt;this.motion.y=this.velocityY*dt;this.motion.z=vz*dt;this.controller.computeColliderMovement(this.collider,this.motion);const move=this.controller.computedMovement(), p=this.body.translation();this.grounded=this.controller.computedGrounded();this.nextPosition.x=p.x+move.x;this.nextPosition.y=p.y+move.y;this.nextPosition.z=p.z+move.z;this.body.setNextKinematicTranslation(this.nextPosition);if(this.velocityY>0&&move.y<this.velocityY*dt*.5)this.velocityY=0;
    this.mesh.position.set(p.x+move.x,p.y+move.y,p.z+move.z);if(len)this.mesh.rotation.y=Math.atan2(vx,vz);
  }
}
