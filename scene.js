// Reuses Doda's bundled Three.js, GLTF model, lighting and outlined surfaces.
const video = document.querySelector('#background');

const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let renderer, scene, camera, root;
let pointerX=0, pointerY=0, last=0;
function syncMotion(){
  if(motion) motion.textContent=paused?'Play motion':'Pause motion';
  if(motion) motion.setAttribute('aria-pressed',String(paused));
  if(video){if(paused) video.pause(); else video.play().catch(()=>{});}
}
motion?.addEventListener('click',()=>{paused=!paused;syncMotion()});
reduced.addEventListener('change',event=>{paused=event.matches;syncMotion()});
syncMotion();
try {
  renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#scene'),antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputEncoding=THREE.sRGBEncoding;
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.1,100);
  camera.position.z=12;
  scene.add(new THREE.HemisphereLight(0xffffff,0x222222,1.15));
  const key=new THREE.DirectionalLight(0xffffff,1);key.position.set(-4,6,8);scene.add(key);
  const fill=new THREE.DirectionalLight(0xffffff,.22);fill.position.set(5,-3,-5);scene.add(fill);
  root=new THREE.Group();scene.add(root);
  // Uniformly sample a fresh rotation axis on each page load.
  const axisZ=Math.random()*2-1;
  const axisAngle=Math.random()*Math.PI*2;
  const axisRadius=Math.sqrt(1-axisZ*axisZ);
  const rotationAxis=new THREE.Vector3(axisRadius*Math.cos(axisAngle),axisRadius*Math.sin(axisAngle),axisZ);

  function layout(){
    renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    root.position.set(innerWidth<650?1.1:3,innerWidth<650?1.3:0,0);
    renderer.render(scene,camera);
  }
  function displayModel(gltf){
    const model=gltf.scene, meshes=[];
    model.traverse(node=>{if(node.isMesh)meshes.push(node)});
    for(const node of meshes){
      node.material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
      const outline=new THREE.Mesh(node.geometry,new THREE.MeshBasicMaterial({color:0x000000,side:THREE.BackSide,depthWrite:false}));
      outline.scale.multiplyScalar(1.12); // Black outline omitted for a bright white silhouette.
      // Mesh tubes give consistently thick edges; WebGL line widths are often limited to 1px.
      const edgeGeometry=new THREE.EdgesGeometry(node.geometry,18);
      const positions=edgeGeometry.getAttribute('position');
      node.geometry.computeBoundingBox();
      const localSize=node.geometry.boundingBox.getSize(new THREE.Vector3());
      const edgeRadius=Math.max(localSize.x,localSize.y,localSize.z)*0.0005833333333333333;
      const edgeMaterial=new THREE.MeshBasicMaterial({color:0x000000});
      const cylinderGeometry=new THREE.CylinderGeometry(edgeRadius,edgeRadius,1,6);
      const edgeCount=positions.count/2;
      const thickEdges=new THREE.InstancedMesh(cylinderGeometry,edgeMaterial,edgeCount);
      const start=new THREE.Vector3(),end=new THREE.Vector3(),direction=new THREE.Vector3();
      const transform=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
      for(let i=0;i<edgeCount;i++){
        start.fromBufferAttribute(positions,i*2);end.fromBufferAttribute(positions,i*2+1);
        direction.subVectors(end,start);
        transform.position.copy(start).add(end).multiplyScalar(.5);
        transform.scale.set(1,direction.length(),1);
        transform.quaternion.setFromUnitVectors(up,direction.normalize());
        transform.updateMatrix();thickEdges.setMatrixAt(i,transform.matrix);
      }
      thickEdges.instanceMatrix.needsUpdate=true;
      node.add(thickEdges);
      edgeGeometry.dispose();
    }
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    const holder=new THREE.Group();holder.add(model);holder.scale.setScalar(13.5/Math.max(size.x,size.y,size.z));root.add(holder);layout();
  }
  const loader = new THREE.GLTFLoader();
  const reportError = error => console.warn('Background shape unavailable', error);
  if (location.protocol === 'file:') {
    // Browsers restrict fetching binary files when the page is opened directly.
    const script = document.createElement('script');
    script.src = 'assets/local-shape.js';
    script.onload = () => {
      const bytes = Uint8Array.from(atob(window.localShape), char => char.charCodeAt(0));
      delete window.localShape;
      loader.parse(bytes.buffer, '', displayModel, reportError);
    };
    script.onerror = reportError;
    document.head.append(script);
  } else {
    loader.load('assets/shape.glb', displayModel, undefined, reportError);
  }
  addEventListener('resize',layout);layout();
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){pointerX=(e.clientX/innerWidth-.5)*.2;pointerY=(e.clientY/innerHeight-.5)*.2}},{passive:true});
  function frame(now){
    const delta=Math.min((now-last)/1000,.05);last=now;
    if(!paused&&!document.hidden){root.rotateOnWorldAxis(rotationAxis,delta*.193);camera.position.x+=(pointerX-camera.position.x)*.025;renderer.render(scene,camera)}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
} catch(error){console.warn('3D unavailable; showing video background',error)}
