import * as THREE from 'three';

const names=['Доедь до точки','Пять чекпоинтов','Пассажир без столкновений'];
const routes=[[[5,-72]],[[5,-72],[5,-8],[-72,5],[-5,5],[5,72]],[[-5,72]]];
const durations=[60,90,120];
export class Missions {
  active=-1;step=0;remaining=0;hits=0;money=0;completed=0;goalX=0;goalZ=0;
  private marker:THREE.InstancedMesh;private arrow:THREE.Mesh;private matrix=new THREE.Object3D();private hitCooldown=0;private lastText='';private toastTimer=0;
  private lastSecond=-1;private lastStep=-1;private lastHits=-1;private driving=false;private lastDriving=false;private status:HTMLElement;private board:HTMLElement;private toast:HTMLElement;private moneyLabel:HTMLElement;
  constructor(scene:THREE.Scene,private changed:()=>void){
    this.marker=new THREE.InstancedMesh(new THREE.SphereGeometry(2.2,12,8),new THREE.MeshStandardMaterial({color:0xc8f275,emissive:0x93cb32,emissiveIntensity:1.6,transparent:true,opacity:.65,roughness:.3}),1);this.marker.frustumCulled=false;this.marker.visible=false;scene.add(this.marker);this.arrow=new THREE.Mesh(new THREE.ConeGeometry(.5,1,3),new THREE.MeshBasicMaterial({color:0xffffff}));this.arrow.rotation.z=Math.PI;this.arrow.visible=false;scene.add(this.arrow);
    const root=document.createElement('div');root.innerHTML='<div class="mission-select" id="mission-select"><div class="mission-heading">МАРШРУТЫ <span>ВЫБЕРИТЕ МИССИЮ</span></div><button data-mission="0"><b>01</b> Доедь до точки <span>60 СЕК ↗</span></button><button data-mission="1"><b>02</b> Пять чекпоинтов <span>90 СЕК ↗</span></button><button data-mission="2"><b>03</b> Пассажир <span>БЕЗ АВАРИЙ ↗</span></button></div><div id="mission-board" class="mission-board" hidden><div class="mission-heading">АКТИВНАЯ МИССИЯ</div><strong id="mission-status"></strong><button id="mission-exit">ВЫЙТИ ИЗ МИССИИ ×</button></div><div class="money-hud">БАЛАНС <strong id="money">0</strong> <span>CR</span></div><div class="mission-toast" id="mission-toast" hidden></div>';document.body.appendChild(root);
    this.status=document.getElementById('mission-status')!;this.board=document.getElementById('mission-board')!;this.toast=document.getElementById('mission-toast')!;this.moneyLabel=document.getElementById('money')!;
    root.querySelectorAll<HTMLButtonElement>('[data-mission]').forEach(button=>button.addEventListener('click',()=>this.start(Number(button.dataset.mission))));document.getElementById('mission-exit')!.onclick=()=>this.cancel();
  }
  start(id:number){if(this.active!==-1||id<0||id>2)return;this.active=id;this.step=0;this.hits=0;this.hitCooldown=0;this.remaining=durations[id];this.marker.visible=true;this.arrow.visible=true;this.updateGoal();this.board.hidden=false;document.getElementById('mission-select')!.hidden=true;this.toast.hidden=true;this.updateHud(true)}
  private updateGoal(){const pt=routes[this.active][this.step];this.goalX=pt[0];this.goalZ=pt[1];this.arrow.position.set(this.goalX,5.3,this.goalZ);this.matrix.position.set(this.goalX,2.3,this.goalZ);this.matrix.updateMatrix();this.marker.setMatrixAt(0,this.matrix.matrix);this.marker.instanceMatrix.needsUpdate=true;}
  private updateHud(force=false){if(this.active<0)return;const second=Math.max(0,Math.ceil(this.remaining));if(!force&&second===this.lastSecond&&this.step===this.lastStep&&this.hits===this.lastHits&&this.driving===this.lastDriving)return;this.lastSecond=second;this.lastStep=this.step;this.lastHits=this.hits;this.lastDriving=this.driving;const text=`${names[this.active]} · ${second} сек${this.active===1?' · '+(this.step+1)+'/5':''}${this.active===2?' · Удары '+this.hits+'/3':''}${this.driving?'':' · НУЖНА МАШИНА'}`;if(force||text!==this.lastText){this.lastText=text;this.status.textContent=text}}
  private notify(text:string){this.toast.textContent=text;this.toast.hidden=false;this.toast.classList.remove('show');void this.toast.offsetWidth;this.toast.classList.add('show');this.toastTimer=5}
  private end(success:boolean){const id=this.active;if(id<0)return;this.active=-1;this.marker.visible=false;this.arrow.visible=false;this.board.hidden=true;document.getElementById('mission-select')!.hidden=false;if(success){this.money+=500;this.completed|=1<<id;this.moneyLabel.textContent=this.money.toString();this.notify('МИССИЯ ПРОЙДЕНА  +500');this.changed()}else this.notify('МИССИЯ ПРОВАЛЕНА · МОЖНО ПОВТОРИТЬ')}
  cancel(){if(this.active<0)return;this.active=-1;this.marker.visible=false;this.arrow.visible=false;this.board.hidden=true;document.getElementById('mission-select')!.hidden=false;this.notify('МИССИЯ ОТМЕНЕНА')}
  collision(){if(this.active!==2||this.hitCooldown>0)return;this.hits++;this.hitCooldown=1;this.updateHud(true);if(this.hits>=3)this.end(false)}
  update(dt:number,driving:boolean,carX:number,carZ:number){
    if(this.toastTimer>0){this.toastTimer-=dt;if(this.toastTimer<=0){this.toast.classList.remove('show')}}
    if(this.active<0)return;this.driving=driving;this.remaining-=dt;this.hitCooldown=Math.max(0,this.hitCooldown-dt);if(this.remaining<=0){this.remaining=0;this.end(false);return}if(driving&&(carX-this.goalX)**2+(carZ-this.goalZ)**2<36){this.step++;if(this.step>=routes[this.active].length){this.end(true);return}this.updateGoal()}this.updateHud();
  }
  restore(money:unknown,completed:unknown){this.money=typeof money==='number'&&Number.isSafeInteger(money)&&money>=0?money:0;this.completed=typeof completed==='number'&&Number.isInteger(completed)&&completed>=0&&completed<=7?completed:0;this.moneyLabel.textContent=this.money.toString()}
}
