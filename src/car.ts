import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export class Car {
  body:RAPIER.RigidBody; collider:RAPIER.Collider; controller:RAPIER.DynamicRayCastVehicleController; mesh=new THREE.Group();
  constructor(world:RAPIER.World,scene:THREE.Scene){
    this.body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(3,1.2,0).enabledRotations(false,true,false).setLinearDamping(.15).setAngularDamping(1).setCcdEnabled(true));
    this.collider=world.createCollider(RAPIER.ColliderDesc.cuboid(1,.45,2).setMass(900).setFriction(.1).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),this.body);this.controller=world.createVehicleController(this.body);this.controller.indexUpAxis=1;this.controller.setIndexForwardAxis=2;
    const paint=new THREE.MeshStandardMaterial({color:0xd27249,metalness:.65,roughness:.3}),glass=new THREE.MeshStandardMaterial({color:0x263d44,metalness:.6,roughness:.2}),rubber=new THREE.MeshStandardMaterial({color:0x1e2221,roughness:.85});
    const box=(x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:THREE.Material)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;this.mesh.add(m)};
    box(0,0,0,2,.8,4,paint);box(0,.68,-.15,1.7,.7,2,glass);box(0,1.04,-.15,1.72,.12,2,paint);
    const light=new THREE.MeshStandardMaterial({color:0xffe3a4,emissive:0xffc56b,emissiveIntensity:3});for(const x of [-.68,.68])box(x,.08,2.01,.4,.22,.06,light);
    for(let i=0;i<4;i++){const x=i%2===0?-1:1,z=i<2?1.35:-1.35;this.controller.addWheel({x,y:-.25,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.35,.42);this.controller.setWheelSuspensionStiffness(i,30);this.controller.setWheelSuspensionCompression(i,4.4);this.controller.setWheelSuspensionRelaxation(i,5);this.controller.setWheelFrictionSlip(i,3);const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.32,12),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(x,-.35,z);wheel.castShadow=true;this.mesh.add(wheel)}scene.add(this.mesh);
  }
  update(dt:number,keys:Set<string>,active:boolean){const forward=active?(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))):0;const steer=active?(Number(keys.has('KeyA'))-Number(keys.has('KeyD'))):0;const hand=active&&keys.has('Space');for(let i=0;i<4;i++){this.controller.setWheelEngineForce(i,forward*2400);this.controller.setWheelSteering(i,i<2?steer*.42:0);this.controller.setWheelBrake(i,hand&&i>=2?100:(!active?20:0));this.controller.setWheelFrictionSlip(i,hand&&i>=2?.7:3)}this.controller.updateVehicle(dt);const p=this.body.translation(),q=this.body.rotation();this.mesh.position.set(p.x,p.y,p.z);this.mesh.quaternion.set(q.x,q.y,q.z,q.w)}
}
