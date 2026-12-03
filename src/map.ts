const dashed=[4,5], solid:number[]=[];
const targets=[{x:5,z:-72},{x:-5,z:72},{x:5,z:5}];
export class DistrictMap {
  private mini:HTMLCanvasElement;private large:HTMLCanvasElement;private overlay:HTMLElement; private ctx:CanvasRenderingContext2D;private full:CanvasRenderingContext2D;private elapsed=0;isOpen=false;
  constructor(){
    const div=document.createElement('div');div.innerHTML='<button id="map-open" class="map-box" aria-label="Открыть карту"><canvas id="map-mini" width="200" height="200"></canvas><span>КАРТА <b>M ↗</b></span></button><div id="map-overlay" class="map-overlay" hidden><div class="map-header"><div><small>BLOCK / 01</small><h2>Карта квартала<span>.</span></h2></div><button id="map-close">ЗАКРЫТЬ &nbsp; ×</button></div><canvas id="map-full" width="700" height="700"></canvas><div class="map-legend">▲ ВЫ &nbsp;&nbsp; ● МИССИИ &nbsp;&nbsp; ◉ ЦЕЛЬ</div></div>';document.body.appendChild(div);
    this.mini=document.getElementById('map-mini') as HTMLCanvasElement;this.large=document.getElementById('map-full') as HTMLCanvasElement;this.overlay=document.getElementById('map-overlay')!;this.ctx=this.mini.getContext('2d')!;this.full=this.large.getContext('2d')!;
    document.getElementById('map-open')!.addEventListener('click',()=>this.toggle(true));document.getElementById('map-close')!.addEventListener('click',()=>this.toggle(false));
  }
  toggle(open=!this.isOpen){this.isOpen=open;this.overlay.hidden=!open;if(open&&document.pointerLockElement)document.exitPointerLock()}
  update(dt:number,x:number,z:number,angle:number,goalX:number,goalZ:number,hasGoal:boolean){this.elapsed+=dt;if(this.elapsed<.2)return;this.elapsed=0;this.draw(this.ctx,200,x,z,angle,goalX,goalZ,hasGoal);if(this.isOpen)this.draw(this.full,700,x,z,angle,goalX,goalZ,hasGoal)}
  private draw(c:CanvasRenderingContext2D,size:number,x:number,z:number,angle:number,gx:number,gz:number,goal:boolean){
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#263b34';c.fillRect(0,0,size,size);c.save();c.translate(size/2,size/2);const k=size/230;c.scale(k,k);
    c.fillStyle='#69786b';c.fillRect(-100,-100,200,200);c.fillStyle='#34433f';c.fillRect(-94,-94,82,82);c.fillRect(12,-94,82,82);c.fillRect(-94,12,82,82);c.fillRect(12,12,82,82);
    c.strokeStyle='#d8e4cf';c.lineWidth=.6;c.strokeRect(-100,-100,200,200);c.strokeStyle='#d5d9bb';c.setLineDash(dashed);c.beginPath();c.moveTo(0,-100);c.lineTo(0,100);c.moveTo(-100,0);c.lineTo(100,0);c.stroke();c.setLineDash(solid);
    for(let i=0;i<targets.length;i++){c.beginPath();c.fillStyle='#c9e773';c.arc(targets[i].x,targets[i].z,2.2,0,Math.PI*2);c.fill()}
    if(goal){c.beginPath();c.strokeStyle='#ffbd6b';c.lineWidth=1.4;c.arc(gx,gz,4,0,Math.PI*2);c.stroke()}
    c.translate(x,z);c.rotate(-angle);c.beginPath();c.moveTo(0,-5);c.lineTo(-3,3);c.lineTo(0,1.5);c.lineTo(3,3);c.closePath();c.fillStyle='#fff';c.fill();c.restore();
  }
}
