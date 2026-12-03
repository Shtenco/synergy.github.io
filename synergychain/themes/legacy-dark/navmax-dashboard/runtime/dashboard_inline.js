
const RPC = "https://polygon.publicnode.com";
const provider = new ethers.JsonRpcProvider(RPC);
const OWNER = "0x6946999DBCE63b140B1bB9D475F7c357130909E5";
const ZERO = "0x0000000000000000000000000000000000000000";
const TOKENS = {
  USDT:{address:"0xc2132D05D31c914a87C6611C10748AEb04B58e8F",decimals:6,stable:true},
  WPOL:{address:"0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270",decimals:18},
  USDS:{address:"0xb250B2D8e34f2574Dc184F3c1791859f2E24ED50",decimals:18,stable:true},
  SYNA:{address:"0xa747CdBd5f3407652D8D9848F162B3935D563430",decimals:18},
  SYNC:{address:"0x4dbE7608cE94c89E50d7c056F6ed4555fA35C33e",decimals:18},
  SYNR:{address:"0x69F83170e243Be0489AA091220Df42500c33ad80",decimals:18},
  ALTN:{address:"0x0AF69b8F13C975bC558Baf870d6E8ab05B3a8c73",decimals:18}
};
const PAIRS = [
  {label:"WPOL/USDT",address:"0x604229c960e5CACF2aaEAc8Be68Ac07BA9dF81c3",source:"anchor"},
  {label:"SYNA/USDS",address:"0x200df3f99Dba3e77D3218278A1D2a0920893F9Cf",source:"v2"},
  {label:"SYNC/USDS",address:"0x57E30c44664Be6181B3054082303BaF17799A9Cf",source:"v2"},
  {label:"SYNR/USDS",address:"0xF578E539ed4F76f19D1AD4CC99c8dFa0cb6dc4a3",source:"v2"},
  {label:"SYNA/USDT",address:"0x51679660cD752F06B9dc8b4ac36127927c04CF4d",source:"v2"},
  {label:"SYNC/USDT",address:"0x5acB2982A691347023eB193B1F1bb46630C2fafb",source:"v2"},
  {label:"SYNR/USDT",address:"0x9fc577352afA0A5da023902e1b40a1D706908de8",source:"v2"}
];
const DAO = {
  head:"0x6a129D8A9049cF7a030847D4f041b6f0cdEc371C",
  consortium:"0x8ffA82eF21D18FDe2aAb9335187c8a655A102038",
  bridge:"0x980Ba1846E184762BeD1e110051D160aAe10242D",
  children:["0xFDca6904bc3E623E078b18F6c28d57d51A86B444","0x5808b798E81FCEa87adc1Ab87CA58FbE4f67fCb5","0xd31894ee8EEd5eD46E41D9aDD850F59ec63Bf938"]
};
const ercAbi=["function balanceOf(address) view returns(uint256)","function totalSupply() view returns(uint256)"];
const pairAbi=["function getReserves() view returns(uint112,uint112,uint32)","function token0() view returns(address)","function token1() view returns(address)","function totalSupply() view returns(uint256)","function balanceOf(address) view returns(uint256)"];
let latest=null, auto=null;
const fmtUsd=n=>"$"+Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});
const fmt=n=>Number(n||0).toLocaleString("en-US",{maximumFractionDigits:6});
const short=a=>a.slice(0,6)+"..."+a.slice(-4);
function chart(id,type,data,opts={}){return new Chart(document.getElementById(id),{type,data,options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:"rgba(255,255,255,.65)",font:{family:"DM Mono",size:10}}}},scales:{x:{ticks:{color:"rgba(255,255,255,.38)"},grid:{color:"rgba(255,255,255,.06)"}},y:{ticks:{color:"rgba(255,255,255,.38)"},grid:{color:"rgba(255,255,255,.06)"}}},...opts}})}
const charts={
  nav:chart("navChart","line",{labels:[],datasets:[{label:"TVL",data:[],borderColor:"#00e664",backgroundColor:"rgba(0,230,100,.12)",tension:.35,fill:true},{label:"Owner NAV",data:[],borderColor:"#40c8ff",backgroundColor:"rgba(64,200,255,.08)",tension:.35,fill:true}]}),
  mcap:chart("mcapChart","bar",{labels:[],datasets:[{label:"MCAP USD",data:[],backgroundColor:["#00e664","#40c8ff","#b060ff","#ffb030","#ff6060"]}]}),
  pair:chart("pairChart","bar",{labels:[],datasets:[{label:"Pool TVL",data:[],backgroundColor:"rgba(0,230,100,.65)"}]}),
  gas:chart("gasChart","line",{labels:[],datasets:[{label:"owed POL",data:[],borderColor:"#ffb030",tension:.35},{label:"paid POL",data:[],borderColor:"#00e664",tension:.35}]})
};
async function erc(symbol){const t=TOKENS[symbol];return new ethers.Contract(t.address,ercAbi,provider)}
async function readPair(p){
  const c=new ethers.Contract(p.address,pairAbi,provider);
  const [r,t0,t1,ts,lp]=await Promise.all([c.getReserves(),c.token0(),c.token1(),c.totalSupply(),c.balanceOf(OWNER)]);
  const s0=Object.keys(TOKENS).find(k=>TOKENS[k].address.toLowerCase()===t0.toLowerCase())||"UNK0";
  const s1=Object.keys(TOKENS).find(k=>TOKENS[k].address.toLowerCase()===t1.toLowerCase())||"UNK1";
  const a0=Number(ethers.formatUnits(r[0],TOKENS[s0]?.decimals||18));
  const a1=Number(ethers.formatUnits(r[1],TOKENS[s1]?.decimals||18));
  return {...p,token0:s0,token1:s1,reserve0:a0,reserve1:a1,totalSupply:Number(ethers.formatUnits(ts,18)),ownerLp:Number(ethers.formatUnits(lp,18))};
}
function priceFromPair(pair,symbol,stable){
  const stableDec=stable==="USDT"?6:18;
  if(pair.token0===symbol && pair.token1===stable) return pair.reserve1/pair.reserve0;
  if(pair.token1===symbol && pair.token0===stable) return pair.reserve0/pair.reserve1;
  return null;
}
async function buildSnapshot(){
  const blockNumber=await provider.getBlockNumber();
  const [polWei,pairs]=await Promise.all([provider.getBalance(OWNER),Promise.all(PAIRS.map(readPair))]);
  const wpolAnchor=pairs.find(p=>p.label==="WPOL/USDT");
  const wpolPrice=priceFromPair(wpolAnchor,"WPOL","USDT");
  const prices={USDT:1,USDS:1,WPOL:wpolPrice};
  for(const s of ["SYNA","SYNC","SYNR"]){
    const pUsds=priceFromPair(pairs.find(p=>p.label===`${s}/USDS`),s,"USDS");
    const pUsdt=priceFromPair(pairs.find(p=>p.label===`${s}/USDT`),s,"USDT");
    const w1=pairs.find(p=>p.label===`${s}/USDS`).reserve1;
    const w2=pairs.find(p=>p.label===`${s}/USDT`).reserve1;
    prices[s]=((pUsds*w1)+(pUsdt*w2))/(w1+w2);
  }
  const tokens=[];
  for(const s of Object.keys(TOKENS)){
    const c=await erc(s);
    const [bal,supply]=await Promise.all([c.balanceOf(OWNER),c.totalSupply()]);
    const amount=Number(ethers.formatUnits(bal,TOKENS[s].decimals));
    const total=Number(ethers.formatUnits(supply,TOKENS[s].decimals));
    const price=prices[s]??null;
    tokens.push({symbol:s,address:TOKENS[s].address,amount,supply:total,price_usd:price,mcap_usd:price==null?null:price*total,owner_value_usd:price==null?null:price*amount});
  }
  let systemTvl=0, ownedLp=0, wpolAnchorTvl=0;
  const pairRows=pairs.map(p=>{
    const v0=(prices[p.token0]??0)*p.reserve0, v1=(prices[p.token1]??0)*p.reserve1, tvl=v0+v1;
    const share=p.totalSupply?p.ownerLp/p.totalSupply:0, ownerValue=tvl*share;
    if(p.source==="v2"){systemTvl+=tvl; ownedLp+=ownerValue}else{wpolAnchorTvl+=tvl}
    const stable=p.token0==="USDT"||p.token0==="USDS"?p.reserve0:(p.token1==="USDT"||p.token1==="USDS"?p.reserve1:null);
    return {...p,tvl_usd:tvl,owner_value_usd:ownerValue,owner_share_pct:share*100,stable_reserve:stable};
  });
  const ownerBalances=tokens.reduce((a,t)=>a+(t.owner_value_usd||0),0)+Number(ethers.formatEther(polWei))*wpolPrice;
  const mcap=tokens.reduce((a,t)=>a+(["SYNA","SYNC","SYNR","USDS"].includes(t.symbol)?(t.mcap_usd||0):0),0);
  let gas={owed_pol:0,paid_pol:0,target_pol:0};
  try{
    const state=await fetch("/synergy.github.io/synergychain/api/ledger").then(r=>r.json());
    const l=state.ledger||{};
    gas.owed_pol=Number(BigInt(l.owed_wei||0))/1e18; gas.paid_pol=Number(BigInt(l.paid_wei||0))/1e18;
  }catch(e){}
  return {timestamp:new Date().toISOString(),blockNumber,summary:{system_tvl_usd:systemTvl,owned_lp_usd:ownedLp,owner_nav_usd:ownerBalances+ownedLp,tokens_mcap_usd:mcap,wpol_anchor_tvl_usd:wpolAnchorTvl,owner_pol:Number(ethers.formatEther(polWei)),owner_wpol:tokens.find(t=>t.symbol==="WPOL").amount,owner_usdt:tokens.find(t=>t.symbol==="USDT").amount,owner_usds:tokens.find(t=>t.symbol==="USDS").amount},tokens,pairs:pairRows,dao:DAO,gas};
}
function render(s){
  latest=s; liveDot.className="dot ok"; statusText.textContent="LIVE"; blockText.textContent="BLOCK "+s.blockNumber; snapshotTime.textContent=new Date(s.timestamp).toLocaleString();
  systemTvl.textContent=fmtUsd(s.summary.system_tvl_usd); ownerNav.textContent=fmtUsd(s.summary.owner_nav_usd); mcapTotal.textContent=fmtUsd(s.summary.tokens_mcap_usd); polReserve.textContent=fmt(s.summary.owner_pol)+" POL";
  cards.innerHTML=[
    ["WPOL/USDT",fmtUsd(s.summary.wpol_anchor_tvl_usd),"External anchor excluded from NAV","cyan"],
    ["Owned LP",fmtUsd(s.summary.owned_lp_usd),"Owner share across six V2 pools","hot"],
    ["POL owed",fmt(s.gas.owed_pol)+" POL","Unpaid x3 gas compensation ledger","gold"],
    ["USDT reserve",fmt(s.summary.owner_usdt)+" USDT","Owner liquid USDT after LP cycles","purple"]
  ].map(([k,v,d,c])=>`<div class="card ${c}"><div class="k">${k}</div><div class="v">${v}</div><div class="sub">${d}</div></div>`).join("");
  tokenRows.innerHTML=s.tokens.map(t=>`<tr><td>${t.symbol}</td><td>${t.price_usd==null?"--":fmtUsd(t.price_usd)}</td><td>${fmt(t.supply)}</td><td>${t.mcap_usd==null?"--":fmtUsd(t.mcap_usd)}</td><td>${fmt(t.amount)}</td><td>${t.owner_value_usd==null?"--":fmtUsd(t.owner_value_usd)}</td></tr>`).join("");
  pairRows.innerHTML=s.pairs.map(p=>`<tr><td>${p.label}</td><td>${fmt(p.reserve0)} ${p.token0}</td><td>${fmt(p.reserve1)} ${p.token1}</td><td>${fmtUsd(p.tvl_usd)}</td><td>${fmtUsd(p.owner_value_usd)}</td><td>${fmt(p.owner_share_pct)}%</td></tr>`).join("");
  const v2Pairs=s.pairs.filter(p=>p.source==="v2");
  const stableReserve=v2Pairs.reduce((a,p)=>a+(p.stable_reserve||0),0);
  const avgShare=v2Pairs.length?v2Pairs.reduce((a,p)=>a+(p.owner_share_pct||0),0)/v2Pairs.length:0;
  v2PairCount.textContent=String(v2Pairs.length);
  v2StableReserve.textContent=fmt(stableReserve);
  v2OwnerShare.textContent=fmt(avgShare)+"%";
  gasPaid.textContent=fmt(s.gas.paid_pol);
  gasOwed.textContent=fmt(s.gas.owed_pol);
  gasMode.textContent="POL";
  headDao.textContent=short(DAO.head);
  bridgeState.textContent=short(DAO.bridge)+" · configured";
  consortiumState.textContent=short(DAO.consortium);
  childDaos.innerHTML=DAO.children.map((a,i)=>`<div class="dao-child"><b>Cell ${i+1}</b><span>${short(a)}</span></div>`).join("");
  charts.mcap.data.labels=s.tokens.filter(t=>["SYNA","SYNC","SYNR","USDS"].includes(t.symbol)).map(t=>t.symbol); charts.mcap.data.datasets[0].data=s.tokens.filter(t=>["SYNA","SYNC","SYNR","USDS"].includes(t.symbol)).map(t=>t.mcap_usd||0); charts.mcap.update();
  charts.pair.data.labels=s.pairs.filter(p=>p.source==="v2").map(p=>p.label); charts.pair.data.datasets[0].data=s.pairs.filter(p=>p.source==="v2").map(p=>p.tvl_usd); charts.pair.update();
  appendHistoryPoint(s);
}
function appendHistoryPoint(s){const l=new Date(s.timestamp).toLocaleTimeString();charts.nav.data.labels.push(l);charts.nav.data.datasets[0].data.push(s.summary.system_tvl_usd);charts.nav.data.datasets[1].data.push(s.summary.owner_nav_usd);charts.gas.data.labels.push(l);charts.gas.data.datasets[0].data.push(s.gas.owed_pol);charts.gas.data.datasets[1].data.push(s.gas.paid_pol);for(const c of [charts.nav,charts.gas]){while(c.data.labels.length>80){c.data.labels.shift();c.data.datasets.forEach(d=>d.data.shift())}c.update()}}
async function refresh(){try{statusText.textContent="READING";liveDot.className="dot";render(await buildSnapshot())}catch(e){console.error(e);statusText.textContent="RPC ERROR";liveDot.className="dot bad"}}
async function saveSql(){if(!latest)await refresh();try{const r=await fetch("/synergy.github.io/synergychain/api/snapshot",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(latest)}).then(r=>r.json());statusText.textContent=r.ok?"SQL SAVED #"+r.snapshot_id:"SQL ERROR"}catch(e){localStorage.setItem("navmax:lastSnapshot",JSON.stringify(latest));statusText.textContent="SQL OFFLINE / LOCAL SAVED"}}
async function loadHistory(){try{const h=await fetch("/synergy.github.io/synergychain/api/history?limit=80").then(r=>r.json());if(h.ok&&h.snapshots.length){charts.nav.data.labels=[];charts.nav.data.datasets.forEach(d=>d.data=[]);charts.gas.data.labels=[];charts.gas.data.datasets.forEach(d=>d.data=[]);h.snapshots.forEach(x=>appendHistoryPoint(x.payload));}}catch(e){}}
refreshBtn.onclick=refresh;saveBtn.onclick=saveSql;autoBtn.onclick=()=>{if(auto){clearInterval(auto);auto=null;autoBtn.textContent="AUTO 60S"}else{auto=setInterval(refresh,60000);autoBtn.textContent="AUTO ON"}};
loadHistory().then(refresh);
