'use strict';
const CMPreview={dispose:null,show(element,samples){this.dispose?.();this.dispose=null;element.replaceChildren();if(!samples?.length||typeof THREE==='undefined'){element.textContent=CM_TEXT.noPreview;return;}
  const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}),camera=new THREE.PerspectiveCamera(42,1,.01,100000);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));element.append(renderer.domElement);
  const geo=new THREE.BoxGeometry(.92,.92,.92),mat=new THREE.MeshNormalMaterial(),mesh=new THREE.InstancedMesh(geo,mat,Math.min(samples.length,2048)),matrix=new THREE.Matrix4();
  const points=samples.slice(0,2048).map(s=>new THREE.Vector3(...s.at));const box=new THREE.Box3().setFromPoints(points),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z,3);points.forEach((p,i)=>{p.sub(center);matrix.makeTranslation(p.x,p.y,p.z);mesh.setMatrixAt(i,matrix);});scene.add(mesh);
  let angle=.65,drag=false,lastX=0;const draw=()=>{const w=element.clientWidth,h=element.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.position.set(Math.sin(angle)*extent*1.8,extent*1.15,Math.cos(angle)*extent*1.8);camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera);};
  const down=e=>{drag=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);},move=e=>{if(drag){angle+=(e.clientX-lastX)*.008;lastX=e.clientX;draw();}},up=()=>drag=false;
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);const observer=new ResizeObserver(draw);observer.observe(element);draw();
  this.dispose=()=>{observer.disconnect();geo.dispose();mat.dispose();mesh.dispose?.();renderer.dispose();renderer.forceContextLoss();element.replaceChildren();};
}};
