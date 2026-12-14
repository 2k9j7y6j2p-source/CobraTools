'use strict';
function createDecorCollector(){
  'use strict';
  const MAX_ROOM=6000,MAX_MODULES=8,MAX_ITEMS=400,MAX_SIDE=24,MAX_SAVED=160;
  const round=n=>Math.round(n*100)/100;
  const num=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
  const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  const cmp=(a,b)=>a<b?-1:a>b?1:0;
  const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const technical=/\b(?:wired|stack helper|stack tile|piso magico|lajota magica)\b|(?:^|_)(?:wf|wired|stackhelper|stack_helper|magic_tile)(?:_|$)/i;
  const flat=/\b(?:floor|tile|piso|lajota|pavimento|ground|chao)\b|(?:^|_)(?:floor|tile|piso|ground)(?:_|$)/i;
  const accents=/\b(?:statue|estatua|fountain|fonte|chafariz|sculpture|escultura|monument|monumento|tree|arvore|palmeira|altar|archway|portal)\b/i;
  function signature(items){
    if(!Array.isArray(items)||!items.length)return '';
    const x=Math.min(...items.map(o=>o.dx)),y=Math.min(...items.map(o=>o.dy)),z=Math.min(...items.map(o=>o.rz));
    const rows=items.map(o=>JSON.stringify([o.spriteId,o.dx-x,o.dy-y,round(o.rz-z),o.rot,String(o.state??''),o.height??null])).sort(cmp);
    return JSON.stringify(rows);
  }
  function bounds(rows){let x=Infinity,y=Infinity,x2=-Infinity,y2=-Infinity;for(const o of rows){x=Math.min(x,o.x);y=Math.min(y,o.y);x2=Math.max(x2,o.x+o.w);y2=Math.max(y2,o.y+o.d);}return{x,y,w:x2-x,d:y2-y};}
  function extract(input){
    if(!input||!Array.isArray(input.items)||!integer(input.owner,1,2147483647))throw Error('Identidade ou lista de mobis inválida.');
    if(input.items.length>MAX_ROOM)throw Error('Quarto com mais de '+MAX_ROOM+' mobis. Divida a leitura por áreas antes de tentar novamente.');
    let excluded=0,unknown=0,invalid=0;const rows=[],freq=new Map(),seen=new Set();
    for(const i of input.items){
      if(!i||i.ownerId!==input.owner)continue;
      if(!integer(i.id,1,2147483647)||seen.has(i.id)||!integer(i.spriteId,1,2147483647)||!integer(i.x,0,127)||!integer(i.y,0,127)||!num(i.z,-25,100)||!integer(i.rot,0,7)||!num(i.ground,-25,63)){invalid++;continue;}
      seen.add(i.id);
      if(!integer(i.w,1,64)||!integer(i.d,1,64)){unknown++;continue;}
      const text=fold(i.name+' '+i.classname);if(i.technical||technical.test(text)){excluded++;continue;}
      const [w,d]=i.rot===2||i.rot===6?[i.d,i.w]:[i.w,i.d];if(i.x+w>128||i.y+d>128){invalid++;continue;}
      const o={id:i.id,spriteId:i.spriteId,name:String(i.name||i.classname||'Mobi '+i.spriteId).slice(0,100),classname:String(i.classname||'').slice(0,100),x:i.x,y:i.y,z:round(i.z),ground:round(i.ground),rot:i.rot,state:String(i.state??'').slice(0,250),height:num(i.height,0,63)?i.height:null,w,d,text};
      rows.push(o);if(Math.abs(o.z-o.ground)<.12&&o.height!==null&&o.height<=.2&&flat.test(text))freq.set(o.spriteId,(freq.get(o.spriteId)||0)+1);
    }
    const items=rows.filter(o=>{const skip=(freq.get(o.spriteId)||0)>=12&&o.height!==null&&o.height<=.2&&Math.abs(o.z-o.ground)<.12&&flat.test(o.text);if(skip)excluded++;return !skip;});
    if(!items.length)return {modules:[],excluded,unknown,invalid,eligible:0};
    // Index occupied squares; group neighboring decorations, including all vertical stacks.
    const parent=items.map((_,i)=>i),rank=items.map(()=>0),grid=new Map();
    function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
    function union(a,b){a=root(a);b=root(b);if(a===b)return;if(rank[a]<rank[b])[a,b]=[b,a];parent[b]=a;if(rank[a]===rank[b])rank[a]++;}
    let work=0;
    for(const [i,o] of items.entries()){
      work+=o.w*o.d;if(work>300000)throw Error('Geometria muito grande para leitura segura.');
      for(let x=o.x;x<o.x+o.w;x++)for(let y=o.y;y<o.y+o.d;y++){
        const key=x+','+y,old=grid.get(key);if(old!==undefined)union(i,old);else grid.set(key,i);
      }
    }
    // Orthogonal or diagonal adjacency, with one empty square allowed along a straight line.
    for(const [key,i] of grid){const [x,y]=key.split(',').map(Number);for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1],[2,0],[0,2]]){const j=grid.get((x+dx)+','+(y+dy));if(j!==undefined)union(i,j);}}
    const groups=new Map();
    items.forEach((o,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);});
    // A dense whole room may be one component. Prefer cuts through empty space; keep intersecting items together.
    function split(group,depth=0){
      const b=bounds(group);if(group.length<=MAX_ITEMS&&b.w<=MAX_SIDE&&b.d<=MAX_SIDE)return[group];
      if(depth>=12||group.length<2)return[];
      let best=null;for(const axis of ['x','y']){
        const start=b[axis],span=axis==='x'?b.w:b.d,dim=axis==='x'?'w':'d';for(let cut=start+1;cut<start+span;cut++){
          let left=0,right=0,cross=0;for(const o of group){if(o[axis]+o[dim]<=cut)left++;else if(o[axis]>=cut)right++;else cross++;}
          if(!left||!right)continue;
          // Crossings are penalized; do not sever a tall stack at the same coordinates.
          const score=cross*8+Math.abs(left-right)*.18;
          if(!best||score<best.score)best={axis,cut,score};
        }
      }
      if(!best)return[];
      const a=[],b2=[];for(const o of group){(o[best.axis]<best.cut?a:b2).push(o);}
      if(!a.length||!b2.length)return[];
      return [...split(a,depth+1),...split(b2,depth+1)];
    }
    const candidates=[];
    for(const g of groups.values())for(const part of split(g)){
      const b=bounds(part),base=Math.min(...part.map(o=>o.ground)),types=new Map(),stacks=new Map();
      for(const o of part){types.set(o.spriteId,(types.get(o.spriteId)||0)+1);const k=o.x+','+o.y;stacks.set(k,(stacks.get(k)||0)+1);}
      const elevated=part.filter(o=>o.z-o.ground>.25).length,stacked=[...stacks.values()].filter(n=>n>1).length;
      const feature=part.filter(o=>accents.test(o.text)).length;
      if(part.length<2&&!(feature||b.w*b.d>=4||part[0].height>=2))continue;
      const output=part.map(o=>({name:o.name,classname:o.classname,spriteId:o.spriteId,dx:o.x-b.x,dy:o.y-b.y,rz:round(o.z-base),rot:o.rot,state:o.state,height:o.height})).sort((a,b)=>a.rz-b.rz||a.dy-b.dy||a.dx-b.dx||a.spriteId-b.spriteId||cmp(a.state,b.state));
      if(output.some(o=>o.rz< -25||o.rz>63||o.rz+(o.height??1)>63))continue;
      const score=round(Math.min(part.length,100)*.65+types.size*3+Math.min(elevated,35)*1.5+Math.min(stacked,15)*3+Math.min(feature,8)*4+Math.min(b.w*b.d,64)*.08);
      const top=[...types].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0][0],main=part.find(o=>o.spriteId===top);
      const kind=stacked||elevated>=3?'Estrutura':feature?'Destaque':'Decoração';
      candidates.push({name:(kind+' · '+main.name).slice(0,40),items:output,w:b.w,h:b.d,score,kind,sourceX:b.x,sourceY:b.y,signature:signature(output)});
    }
    candidates.sort((a,b)=>b.score-a.score||b.items.length-a.items.length||cmp(a.signature,b.signature));
    const unique=[],sigs=new Set();for(const c of candidates){if(sigs.has(c.signature))continue;sigs.add(c.signature);unique.push(c);if(unique.length>=MAX_MODULES)break;}
    return{modules:unique,excluded,unknown,invalid,eligible:items.length};
  }
  function available(candidates,projects,owner){const sigs=new Set();let saved=0;for(const p of projects||[]){if(p.decorSource&&p.decorSource.owner!==owner)continue;if(p.decorSource)saved++;if(Array.isArray(p.items)&&p.items.length&&p.items.length<=MAX_ITEMS)sigs.add(signature(p.items));}return{modules:candidates.filter(c=>!sigs.has(c.signature)).slice(0,Math.max(0,MAX_SAVED-saved)),duplicates:candidates.filter(c=>sigs.has(c.signature)).length,remaining:Math.max(0,MAX_SAVED-saved)};}
  return{extract,signature,available,MAX_SAVED};
}
module.exports=createDecorCollector();
