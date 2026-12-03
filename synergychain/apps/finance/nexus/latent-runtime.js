(()=>{
'use strict';
function zeros(n){return new Float32Array(n)}
function reluSparse(v){let mean=0;for(let i=0;i<v.length;i++){if(v[i]<0)v[i]=0;mean+=v[i]}mean/=Math.max(1,v.length);const th=.10*mean;let norm=0;for(let i=0;i<v.length;i++){v[i]=Math.max(0,v[i]-th);norm+=v[i]*v[i]}norm=Math.sqrt(norm)||1;for(let i=0;i<v.length;i++)v[i]/=norm;return v}
function mv(W,x,b=null){const out=new Float32Array(W.length);for(let i=0;i<W.length;i++){const r=W[i];let s=b?Number(b[i]||0):0;for(let j=0;j<r.length;j++){const a=Number(r[j]||0);if(a)s+=a*x[j]}out[i]=s}return out}
function add(...xs){const n=xs[0].length,o=new Float32Array(n);for(const x of xs)for(let i=0;i<n;i++)o[i]+=x[i];return o}
function scale(x,a){const o=new Float32Array(x.length);for(let i=0;i<x.length;i++)o[i]=x[i]*a;return o}
function mix(a,b,wa,wb){const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=wa*a[i]+wb*b[i];return o}
function l1(a,b){let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length}
function sigmoid(x){return 1/(1+Math.exp(-Math.max(-40,Math.min(40,x))))}
function topK(a,k){return [...a].map((v,i)=>({i,v})).sort((x,y)=>y.v-x.v).slice(0,k)}
function softmaxTop(a,k=8){const top=topK(a,k),m=top[0]?.v||0;let z=0;for(const x of top){x.p=Math.exp(Math.max(-30,x.v-m));z+=x.p}const out=new Float32Array(a.length);for(const x of top)out[x.i]=x.p/(z||1);return out}
function cosine(a,b){let s=0,aa=0,bb=0;for(let i=0;i<a.length;i++){s+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return s/(Math.sqrt(aa*bb)||1)}
function create(model){
 if(!model||!model.weights)throw Error('latent model missing');
 const W=model.weights,H=model.hiddenSize,C=model.inputDomains.length,domainIndex=Object.fromEntries(model.inputDomains.map((c,i)=>[c,i]));
 const opThreshold=Number(model.training?.operatorThreshold||.4),cfg=model.reasoningSteps||{},memCfg=model.memory||{};
 let fast=[];
 function memoryFromHistory(categories){let S=zeros(H);for(const c of categories.slice(-8)){const i=domainIndex[c];if(i===undefined)continue;const x=zeros(C);x[i]=1;S=reluSparse(add(mv(W.mem_in_w,x,W.mem_in_b),scale(mv(W.mem_rec_w,S),.58)))}return S}
 function fastRead(h){if(!fast.length)return zeros(H);let sum=zeros(H),z=0;for(const slot of fast){const sim=Math.max(0,cosine(h,slot.key));if(sim<=0)continue;const w=sim*slot.weight;z+=w;for(let i=0;i<H;i++)sum[i]+=w*slot.value[i]}if(z)for(let i=0;i<H;i++)sum[i]/=z;return sum}
 function remember(h,category){if(!category||domainIndex[category]===undefined)return;const rate=Number(memCfg.hebbianRate||.12);for(const s of fast)s.weight*=Number(memCfg.decay||.86);fast.unshift({key:Float32Array.from(h),value:Float32Array.from(h),category,weight:1+rate});fast=fast.filter(x=>x.weight>.15).slice(0,Number(memCfg.fastSlots||8))}
 function infer(evidence,historyCategories=[]){
   const q=Float32Array.from(evidence);let qs=0;for(const x of q)qs+=Math.max(0,x);if(qs)for(let i=0;i<q.length;i++)q[i]=Math.max(0,q[i])/qs;
   const S=memoryFromHistory(historyCategories);
   let h=reluSparse(add(mv(W.q_in_w,q,W.q_in_b),scale(mv(W.mem_to_reason_w,S),.70)));
   const min=Number(cfg.min||2),max=Number(cfg.max||8),def=Number(cfg.default||4),conv=Number(cfg.convergence||.018);let steps=0,delta=Infinity;
   for(let r=0;r<max;r++){
     const fr=fastRead(h);
     const hn=reluSparse(add(scale(mv(W.reason_rec_w,h),.62),scale(mv(W.mem_to_reason_w,S),.58),scale(mv(W.q_to_reason_w,q),.85),scale(fr,.08)));
     const next=mix(h,hn,.22,.78);delta=l1(h,next);h=next;steps=r+1;
     if(steps>=min&&((steps>=def&&delta<conv)||delta<conv*.45))break;
   }
   const logits=mv(W.domain_out_w,h,W.domain_out_b);const last=historyCategories[historyCategories.length-1],li=domainIndex[last];if(li!==undefined&&q[li]>=.15)logits[li]+=1.15;const dist=softmaxTop(logits,10),cands=topK(dist,3).map(x=>({category:model.inputDomains[x.i],prob:x.v,logit:logits[x.i]}));
   const opLogits=mv(W.op_out_w,h,W.op_out_b),allOps=[...opLogits].map((x,i)=>({operator:model.operators[i],prob:sigmoid(x)})).sort((a,b)=>b.prob-a.prob);let operators=allOps.filter(x=>x.prob>=opThreshold);if(!operators.length)operators=allOps.slice(0,3);
   return {candidates:cands,operators,steps,convergence:delta,state:Array.from(h),memoryState:Array.from(S),sparsity:Array.from(h).filter(x=>x>0).length/H};
 }
 return {infer,remember,reset(){fast=[]},getFastMemory(){return fast.map(x=>({category:x.category,weight:x.weight}))},domainIndex};
}
window.NexusLatentCQRuntime={create};
})();
