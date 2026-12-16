import{n as e,t}from"./features-BljwdDt0-Cnlm2xXo.js";var n=13,r={unitStart:1,wordStart:15,featureRows:40,length:1768};function i({dim:e,hidden:t}){let n=e,r=n+1,i=r+t*e,a=i+t,o=a+e*t;return{gateWeight:0,gateBias:n,fc1Weight:r,fc1Bias:i,fc2Weight:a,fc2Bias:o,length:o+e}}function a(e){let t=i(e);return`
const DIM = ${e.dim}u;
const HIDDEN = ${e.hidden}u;
const WORDS = ${e.words}u;
const TOP = 24u;
const UNIT_START = ${r.unitStart}u;
const WORD_START = ${r.wordStart}u;
const FEATURE_ROWS = ${r.featureRows}u;
const GATE_BIAS = ${t.gateBias}u;
const FC1_WEIGHT = ${t.fc1Weight}u;
const FC1_BIAS = ${t.fc1Bias}u;
const FC2_WEIGHT = ${t.fc2Weight}u;
const FC2_BIAS = ${t.fc2Bias}u;

struct Best {
  word: u32,
  score: f32,
}

@group(0) @binding(0) var<storage, read> input: array<u32>;
@group(0) @binding(1) var<storage, read> features: array<f32>;
@group(0) @binding(2) var<storage, read> params: array<f32>;
@group(0) @binding(3) var<storage, read_write> unitsOut: array<f32>;

@compute @workgroup_size(1)
fn encode(@builtin(global_invocation_id) id: vec3u) {
  let unit = id.x;
  if (unit >= input[0]) {
    return;
  }
  var pooled = array<f32, DIM>();
  var total = 0.0;
  for (var word = input[UNIT_START + unit]; word < input[UNIT_START + unit + 1u]; word++) {
    let first = input[WORD_START + word];
    let last = input[WORD_START + word + 1u];
    // The explicit zero value matters: without it, the vector of the previous word leaks into this one
    var vector = array<f32, DIM>();
    var weightSum = 0.0;
    for (var feature = first; feature < last; feature++) {
      // Each row of the feature buffer holds its vector, then its weight
      let row = input[FEATURE_ROWS + feature] * (DIM + 1u);
      let weight = features[row + DIM];
      weightSum += weight;
      for (var i = 0u; i < DIM; i++) {
        vector[i] += weight * features[row + i];
      }
    }
    let scale = 1.0 / weightSum;
    var gate = params[GATE_BIAS];
    for (var i = 0u; i < DIM; i++) {
      vector[i] *= scale;
      gate += vector[i] * params[i];
    }
    gate = 1.0 / (1.0 + exp(-gate));
    total += gate;
    for (var i = 0u; i < DIM; i++) {
      pooled[i] += gate * vector[i];
    }
  }
  for (var i = 0u; i < DIM; i++) {
    pooled[i] /= total + 1e-6;
  }
  var hidden: array<f32, HIDDEN>;
  for (var h = 0u; h < HIDDEN; h++) {
    var sum = params[FC1_BIAS + h];
    for (var i = 0u; i < DIM; i++) {
      sum += pooled[i] * params[FC1_WEIGHT + h * DIM + i];
    }
    hidden[h] = max(sum, 0.0);
  }
  var output: array<f32, DIM>;
  var norm = 0.0;
  for (var i = 0u; i < DIM; i++) {
    var sum = pooled[i] + params[FC2_BIAS + i];
    for (var h = 0u; h < HIDDEN; h++) {
      sum += hidden[h] * params[FC2_WEIGHT + i * HIDDEN + h];
    }
    output[i] = sum;
    norm += sum * sum;
  }
  let length = max(sqrt(norm), 1e-12);
  for (var i = 0u; i < DIM; i++) {
    unitsOut[unit * DIM + i] = output[i] / length;
  }
}

@group(0) @binding(4) var<storage, read> unitsIn: array<f32>;
@group(0) @binding(5) var<storage, read> words: array<f32>;
@group(0) @binding(6) var<storage, read_write> scoresOut: array<f32>;

@compute @workgroup_size(64)
fn score(@builtin(global_invocation_id) id: vec3u) {
  let word = id.x;
  let unit = id.y;
  if (word >= WORDS || unit >= input[0]) {
    return;
  }
  var sum = 0.0;
  for (var i = 0u; i < DIM; i++) {
    sum += unitsIn[unit * DIM + i] * words[word * DIM + i];
  }
  scoresOut[unit * WORDS + word] = sum;
}

@group(0) @binding(7) var<storage, read> scoresIn: array<f32>;
@group(0) @binding(8) var<storage, read_write> best: array<Best>;

@compute @workgroup_size(1)
fn select(@builtin(global_invocation_id) id: vec3u) {
  let unit = id.x;
  if (unit >= input[0]) {
    return;
  }
  var topWord: array<u32, TOP>;
  var topScore: array<f32, TOP>;
  for (var i = 0u; i < TOP; i++) {
    topScore[i] = -2.0;
  }
  for (var word = 0u; word < WORDS; word++) {
    let value = scoresIn[unit * WORDS + word];
    if (value <= topScore[TOP - 1u]) {
      continue;
    }
    var slot = TOP - 1u;
    while (slot > 0u && topScore[slot - 1u] < value) {
      topScore[slot] = topScore[slot - 1u];
      topWord[slot] = topWord[slot - 1u];
      slot--;
    }
    topScore[slot] = value;
    topWord[slot] = word;
  }
  for (var i = 0u; i < TOP; i++) {
    best[unit * TOP + i] = Best(topWord[i], topScore[i]);
  }
}
`}var o=class{weights;topIndex=new Uint32Array(24);topScore=new Float64Array(24);constructor(e){this.weights=e}wordVector(t){let{dim:n,rows:r,features:i,featureWeight:a}=this.weights,o=new Float32Array(n),s=0;for(let c of e(t,r)){let e=a[c];s+=e;for(let t=0;t<n;t++)o[t]+=e*i[c*n+t]}for(let e=0;e<n;e++)o[e]/=s;return o}encode(e){let{dim:t,hidden:n,gateWeight:r,gateBias:i,fc1Weight:a,fc1Bias:o,fc2Weight:s,fc2Bias:c}=this.weights,l=new Float32Array(t),u=0;for(let n of e){let e=this.wordVector(n),a=i[0];for(let n=0;n<t;n++)a+=e[n]*r[n];a=1/(1+Math.exp(-a)),u+=a;for(let n=0;n<t;n++)l[n]+=a*e[n]}for(let e=0;e<t;e++)l[e]/=u+1e-6;let d=new Float32Array(n);for(let e=0;e<n;e++){let n=o[e];for(let r=0;r<t;r++)n+=l[r]*a[e*t+r];d[e]=Math.max(n,0)}let f=new Float32Array(t),p=0;for(let e=0;e<t;e++){let t=l[e]+c[e];for(let r=0;r<n;r++)t+=d[r]*s[e*n+r];f[e]=t,p+=t*t}let m=Math.max(Math.sqrt(p),1e-12);for(let e=0;e<t;e++)f[e]/=m;return f}select(e){let{dim:t,words:n,vocabulary:r}=this.weights,{topIndex:i,topScore:a}=this,o=0;for(let s=0;s<r.length;s++){let r=s*t,c=0;for(let i=0;i<t;i++)c+=e[i]*n[r+i];if(o===24&&c<=a[o-1])continue;let l=o<24?o++:o-1;for(;l>0&&a[l-1]<c;)a[l]=a[l-1],i[l]=i[l-1],l--;a[l]=c,i[l]=s}return o}run(e){let t=[];return e.forEach((e,n)=>{let r=this.select(this.encode(e.words));for(let e=0;e<r;e++)t.push({unit:n,word:this.weights.vocabulary[this.topIndex[e]],score:this.topScore[e]})}),t}destroy(){}};function s(e){if(e.length===0)return[];let t={words:e,from:e.join(` `)};return e.length===1?[t]:[t,...[...new Set(e)].map(e=>({words:[e],from:e}))]}function c(e,t,n){if(Math.abs(e.length-t.length)>n)return!1;let r=[],i=Array.from({length:t.length+1},(e,t)=>t);for(let n=1;n<=e.length;n++){let a=[n];for(let o=1;o<=t.length;o++){let s=e[n-1]===t[o-1]?0:1,c=Math.min(i[o]+1,a[o-1]+1,i[o-1]+s);n>1&&o>1&&e[n-1]===t[o-2]&&e[n-2]===t[o-1]&&(c=Math.min(c,r[o-2]+1)),a.push(c)}r=i,i=a}return i[t.length]<=n}function l(e,t){return e.includes(` `)?`related`:t.startsWith(e)?`completion`:c(e,t,e.length>=8?2:1)?`correction`:`related`}var u=3;function d(e,t){for(let n of t)if(n.length>=u&&e!==n&&e.includes(n))return!0;return!1}function f(e,t,n,r){let i=new Set(e.flatMap(e=>e.words)),a=new Map;for(let{unit:n,word:o,score:s}of t){if(s<r||i.has(o)||(a.get(o)?.score??-1)>=s)continue;let t=e[n].from;a.set(o,{word:o,score:Math.min(1,s),from:t,kind:l(t,o)})}let o=[],s=new Set;for(let e of[...a.values()].sort((e,t)=>t.score-e.score)){if(o.length>=n)break;d(e.word,i)||d(e.word,s)||(o.push(e),s.add(e.word))}return o}var p=8,m={MAP_READ:1,COPY_SRC:4,COPY_DST:8,STORAGE:128},h=1;function g({features:e,featureWeight:t,rows:n,dim:r}){let i=new Float32Array(n*(r+1));for(let a=0;a<n;a++)i.set(e.subarray(a*r,(a+1)*r),a*(r+1)),i[a*(r+1)+r]=t[a];return i}var _=class{device;weights;inputBuffer;readBuffer;bestBuffer;buffers;passes;input=new Uint32Array(r.length);constructor(e,t){this.device=e,this.weights=t;let{dim:r,hidden:o,vocabulary:s}=t,c={dim:r,hidden:o,words:s.length},l=i(c),u=new Float32Array(l.length);u.set(t.gateWeight,l.gateWeight),u.set(t.gateBias,l.gateBias),u.set(t.fc1Weight,l.fc1Weight),u.set(t.fc1Bias,l.fc1Bias),u.set(t.fc2Weight,l.fc2Weight),u.set(t.fc2Bias,l.fc2Bias);let d=m.STORAGE,f=this.upload(g(t)),h=this.upload(t.words),_=this.upload(u);this.inputBuffer=e.createBuffer({size:this.input.byteLength,usage:d|m.COPY_DST});let v=e.createBuffer({size:n*r*4,usage:d}),y=e.createBuffer({size:n*s.length*4,usage:d});this.bestBuffer=e.createBuffer({size:312*p,usage:d|m.COPY_SRC}),this.readBuffer=e.createBuffer({size:this.bestBuffer.size,usage:m.MAP_READ|m.COPY_DST}),this.buffers=[f,h,_,this.inputBuffer,v,y,this.bestBuffer,this.readBuffer];let b=e.createShaderModule({code:a(c)}),x=this.inputBuffer;this.passes=[this.createPass(b,`encode`,[[0,x],[1,f],[2,_],[3,v]]),this.createPass(b,`score`,[[0,x],[4,v],[5,h],[6,y]]),this.createPass(b,`select`,[[0,x],[7,y],[8,this.bestBuffer]])]}upload(e){let t=this.device.createBuffer({size:e.byteLength,usage:m.STORAGE,mappedAtCreation:!0});return new Float32Array(t.getMappedRange()).set(e),t.unmap(),t}createPass(e,t,n){let r=this.device.createComputePipeline({layout:`auto`,compute:{module:e,entryPoint:t}});return{pipeline:r,group:this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:n.map(([e,t])=>({binding:e,resource:{buffer:t}}))})}}writeInput(t){let{input:n}=this;n[0]=t.length;let i=0,a=0;t.forEach((t,o)=>{n[r.unitStart+o]=i;for(let o of t.words){n[r.wordStart+i]=a;for(let t of e(o,this.weights.rows))n[r.featureRows+a++]=t;i++}}),n[r.unitStart+t.length]=i,n[r.wordStart+i]=a,this.device.queue.writeBuffer(this.inputBuffer,0,n)}async run(e){this.writeInput(e);let t=this.weights.vocabulary.length,n=this.device.createCommandEncoder(),r=n.beginComputePass(),i=[[e.length,1],[Math.ceil(t/64),e.length],[e.length,1]];this.passes.forEach(({pipeline:e,group:t},n)=>{r.setPipeline(e),r.setBindGroup(0,t),r.dispatchWorkgroups(i[n][0],i[n][1])}),r.end();let a=e.length*24*p;n.copyBufferToBuffer(this.bestBuffer,0,this.readBuffer,0,a),this.device.queue.submit([n.finish()]),await this.readBuffer.mapAsync(h,0,a);let o=this.readBuffer.getMappedRange(0,a),s=new Uint32Array(o.slice(0)),c=new Float32Array(s.buffer);this.readBuffer.unmap();let l=[];for(let t=0;t<e.length;t++)for(let e=0;e<24;e++){let n=(t*24+e)*2;l.push({unit:t,word:this.weights.vocabulary[s[n]],score:c[n+1]})}return l}destroy(){for(let e of this.buffers)e.destroy()}},v=[`features`,`featureWeight`,`words`,`gateWeight`,`gateBias`,`fc1Weight`,`fc1Bias`,`fc2Weight`,`fc2Bias`];function y(e,t,n){let r=new Float32Array(t);for(let i=0,a=0;i<t;i+=4,a+=3){let o=e[a]|e[a+1]<<8|e[a+2]<<16;for(let e=0;e<4&&i+e<t;e++)r[i+e]=((o>>6*e&63)-32)*n}return r}function b(e,t){for(let n=0;n<e.length;n+=t){let r=0;for(let i=n;i<n+t;i++)r+=e[i]**2;let i=Math.max(Math.sqrt(r),1e-12);for(let r=n;r<n+t;r++)e[r]/=i}}function x(e,t){let n=t.shape.reduce((e,t)=>e*t,1),r;return r=t.type===`q6`?y(e.subarray(t.offset),n,t.scale??1):new Float32Array(e.slice(t.offset,t.offset+n*4).buffer),t.unit&&b(r,t.shape.at(-1)),r}function S(e){let t=new DataView(e).getUint32(0,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(e,4,t)));if(n.version!==2)throw Error(`Unsupported weight file version ${String(n.version)}`);let r=new Uint8Array(e,Math.ceil((4+t)/4)*4),i=new Map(n.tensors.map(e=>[e.name,x(r,e)])),a=v.filter(e=>!i.has(e));if(a.length>0)throw Error(`Weight file has no tensor ${a.join(`, `)}`);let{offset:o,length:s}=n.vocabulary,c=new TextDecoder().decode(r.subarray(o,o+s)).split(`
`),l=e=>i.get(e);return{rows:n.rows,dim:n.dim,hidden:n.hidden,vocabulary:c,features:l(`features`),featureWeight:l(`featureWeight`),words:l(`words`),gateWeight:l(`gateWeight`),gateBias:l(`gateBias`),fc1Weight:l(`fc1Weight`),fc1Bias:l(`fc1Bias`),fc2Weight:l(`fc2Weight`),fc2Bias:l(`fc2Bias`)}}function C(){return typeof navigator<`u`&&`gpu`in navigator}async function w(){if(!C())throw Error(`WebGPU is not available in this environment`);let e=await navigator.gpu.requestAdapter();if(!e)throw Error(`WebGPU found no usable GPU adapter`);return e.requestDevice()}async function T(e){if(e instanceof ArrayBuffer)return S(e);let t=await fetch(e??new URL(`/admin-icon/assets/model-DDN0VA93.bin`,``+import.meta.url));if(!t.ok)throw Error(`Download of the weight file failed with HTTP ${t.status}`);return S(await t.arrayBuffer())}async function E({device:e,backend:t=e?`webgpu`:`cpu`}){if(t!==`cpu`)return e??w()}async function D(e={}){let[n,r]=await Promise.all([E(e),T(e.weights)]),i=n?new _(n,r):new o(r),a=Promise.resolve();async function c(e,{limit:n=12,minScore:r=.3,signal:o}={}){let c=s(t(e)),l=a.then(async()=>(o?.throwIfAborted(),c.length>0?i.run(c):[]));a=l.catch(()=>{});let u=await l;return o?.throwIfAborted(),f(c,u,n,r)}return{predict:c,vocabulary:r.vocabulary,backend:n?`webgpu`:`cpu`,dispose:()=>i.destroy()}}export{D as createPredictor,C as isSupported};