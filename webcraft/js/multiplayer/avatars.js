'use strict';
const BHMPAvatars={members(list){if(!BHMP.active)return;const ids=new Set(list.map(m=>m.pid));for(const[pid,peer]of BHMP.peers)if(!ids.has(pid)){this.remove(peer);BHMP.peers.delete(pid);}for(const member of list){if(member.pid===BHMP.pid)continue;if(BHMP.peers.has(member.pid)){Object.assign(BHMP.peers.get(member.pid),member);continue;}
    const root=new THREE.Group(),materials=[],geometries=[],color=new THREE.Color().setHSL((member.pid*.171)%1,.55,.48);const part=(w,h,d,x,y,z,c)=>{const geo=new THREE.BoxGeometry(w,h,d),mat=new THREE.MeshBasicMaterial({color:c}),mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);materials.push(mat);geometries.push(geo);};
    part(.48,.7,.28,0,1.05,0,color);part(.45,.45,.45,0,1.63,0,0xf0c499);part(.2,.7,.24,-.15,.35,0,0x283f61);part(.2,.7,.24,.15,.35,0,0x283f61);part(.16,.6,.22,-.35,1.05,0,color);part(.16,.6,.22,.35,1.05,0,color);
    root.visible=false;game.scene.add(root);BHMP.peers.set(member.pid,{...member,def:{zh:member.name},health:member.hp,root,materials,geometries,pos:root.position,target:new THREE.Vector3(),yaw:0,w:.3,h:1.8,isMPRemote:true,dead:false});
  }},
  poses(states){if(!BHMP.active||!Array.isArray(states))return;for(const[pid,x,y,z,yaw,pitch,hp]of states){if(pid===BHMP.pid){BHMP.hp=hp;if(game.player)game.player.health=hp;continue;}const peer=BHMP.peers.get(pid);if(!peer)continue;peer.target.set(x/100,y/100,z/100);peer.yaw=yaw/1000;peer.hp=peer.health=hp;if(!peer.root.visible){peer.pos.copy(peer.target);peer.root.visible=true;}}BHMPUI.refreshHUD();},
  frame(dt){for(const peer of BHMP.peers.values()){peer.pos.lerp(peer.target,Math.min(1,dt*12));peer.root.rotation.y=peer.yaw;}},
  remove(peer){game.scene?.remove(peer.root);peer.geometries.forEach(g=>g.dispose());peer.materials.forEach(m=>m.dispose());},
  dispose(){for(const p of BHMP.peers.values())this.remove(p);BHMP.peers.clear();}
};
