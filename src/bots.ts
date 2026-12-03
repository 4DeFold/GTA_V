import * as THREE from 'three';

// The walking lanes are outside the building footprints and inside the sidewalks.
const lanes=[[-16,-82,-16,-16],[-16,16,-16,82],[16,-82,16,-16],[16,16,16,82],[-82,-16,-16,-16],[16,-16,82,-16],[-82,16,-16,16],[16,16,82,16]];
const road=[[-99,-99],[99,-99],[99,99],[-99,99]];
export class Bots {
  readonly pedestrians:THREE.InstancedMesh;
  readonly traffic:THREE.InstancedMesh;
  private transform=new THREE.Object3D();
  private pedestrianProgress=new Float32Array(12);
  private trafficProgress=new Float32Array([0,264,528]);
  private x=new Float32Array(12);private z=new Float32Array(12);
  constructor(scene:THREE.Scene){
    this.pedestrians=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.34,.85,4,8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),12);
    this.pedestrians.castShadow=true;this.pedestrians.frustumCulled=false;scene.add(this.pedestrians);
    const colors=[0xaac6c3,0x586f72,0xd4a37a,0x8a9d76,0x7d8394,0xc2a99e];const color=new THREE.Color();for(let i=0;i<12;i++){this.pedestrians.setColorAt(i,color.setHex(colors[i%colors.length]));this.pedestrianProgress[i]=(i%3)/3*2;}
    this.traffic=new THREE.InstancedMesh(new THREE.BoxGeometry(2,1.1,4),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.4}),3);this.traffic.castShadow=true;this.traffic.frustumCulled=false;scene.add(this.traffic);for(let i=0;i<3;i++)this.traffic.setColorAt(i,color.setHex([0x9aa9a1,0x617e89,0xc1a373][i]));
    this.update(0,0,0,3,0);
  }
  update(dt:number,px:number,pz:number,cx:number,cz:number){
    const o=this.transform;
    for(let i=0;i<12;i++){
      const lane=lanes[i%8];let t=this.pedestrianProgress[i];let fraction=t<=1?t:2-t;
      let x=lane[0]+(lane[2]-lane[0])*fraction,z=lane[1]+(lane[3]-lane[1])*fraction;
      const nearPlayer=(x-px)**2+(z-pz)**2<6.25,nearCar=(x-cx)**2+(z-cz)**2<36;
      if(!nearPlayer&&!nearCar)t=(t+dt*1.55/66)%2;
      this.pedestrianProgress[i]=t;fraction=t<=1?t:2-t;x=lane[0]+(lane[2]-lane[0])*fraction;z=lane[1]+(lane[3]-lane[1])*fraction;this.x[i]=x;this.z[i]=z;
      o.position.set(x,1.02+Math.sin(t*150)*.035,z);o.rotation.set(0,Math.atan2(lane[2]-lane[0],lane[3]-lane[1])+(t>1?Math.PI:0),Math.sin(t*150)*.04);o.scale.set(1,1,1);o.updateMatrix();this.pedestrians.setMatrixAt(i,o.matrix);
    }
    this.pedestrians.instanceMatrix.needsUpdate=true;
    for(let i=0;i<3;i++){
      let dist=this.trafficProgress[i];let side=Math.floor(dist/198)%4,offset=dist%198;let a=road[side],b=road[(side+1)%4];let dx=(b[0]-a[0])/198,dz=(b[1]-a[1])/198;let x=a[0]+dx*offset,z=a[1]+dz*offset;
      // Only stop for an obstacle ahead, not for one that is behind or alongside.
      const ahead=(px-x)*dx+(pz-z)*dz,sideways=Math.abs((px-x)*dz-(pz-z)*dx);const carAhead=(cx-x)*dx+(cz-z)*dz,carSide=Math.abs((cx-x)*dz-(cz-z)*dx);
      if(!(ahead>0&&ahead<12&&sideways<3)&&!(carAhead>0&&carAhead<12&&carSide<4))dist=(dist+dt*7)%792;
      this.trafficProgress[i]=dist;side=Math.floor(dist/198)%4;offset=dist%198;a=road[side];b=road[(side+1)%4];dx=(b[0]-a[0])/198;dz=(b[1]-a[1])/198;
      o.position.set(a[0]+dx*offset,.8,a[1]+dz*offset);o.rotation.set(0,Math.atan2(dx,dz),0);o.scale.set(1,1,1);o.updateMatrix();this.traffic.setMatrixAt(i,o.matrix);
    }
    this.traffic.instanceMatrix.needsUpdate=true;
  }
}
