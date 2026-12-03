(() => {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = {
    network: 'sinergy_wallet_network_v31',
    guardians: 'sinergy_wallet_guardians_v3',
    assets: 'sinergy_wallet_assets_v31',
    balances: 'sinergy_wallet_balances_v31'
  };
  const ENTRYPOINT_V08 = '0x4337084d9e255ff0702461cf8895ce9e3b5ff108';
  const presets = {
    sepolia: {key:'sepolia',name:'Ethereum Sepolia',symbol:'ETH',chainId:'11155111',rpcUrl:'https://ethereum-sepolia-rpc.publicnode.com',explorerApi:'https://eth-sepolia.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    ethereum:{key:'ethereum',name:'Ethereum',symbol:'ETH',chainId:'1',rpcUrl:'https://ethereum-rpc.publicnode.com',explorerApi:'https://eth.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    polygon:{key:'polygon',name:'Polygon',symbol:'POL',chainId:'137',rpcUrl:'https://polygon-bor-rpc.publicnode.com',explorerApi:'https://polygon.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    base:{key:'base',name:'Base',symbol:'ETH',chainId:'8453',rpcUrl:'https://mainnet.base.org',explorerApi:'https://base.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    bsc:{key:'bsc',name:'BNB Chain',symbol:'BNB',chainId:'56',rpcUrl:'https://bsc-dataseed.binance.org',explorerApi:'https://bscscan.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    arbitrum:{key:'arbitrum',name:'Arbitrum One',symbol:'ETH',chainId:'42161',rpcUrl:'https://arb1.arbitrum.io/rpc',explorerApi:'https://arbitrum.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    optimism:{key:'optimism',name:'Optimism',symbol:'ETH',chainId:'10',rpcUrl:'https://mainnet.optimism.io',explorerApi:'https://optimism.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    avalanche:{key:'avalanche',name:'Avalanche C-Chain',symbol:'AVAX',chainId:'43114',rpcUrl:'https://api.avax.network/ext/bc/C/rpc',explorerApi:'https://avalanche.blockscout.com',bundlerUrl:'',entryPoint:ENTRYPOINT_V08},
    custom:{key:'custom',name:'Custom EVM',symbol:'ETH',chainId:'1',rpcUrl:'',explorerApi:'',bundlerUrl:'',entryPoint:ENTRYPOINT_V08}
  };
  const chainById = Object.fromEntries(Object.values(presets).map(n => [String(n.chainId), n]));
  const nativeDefaults = ['ethereum','polygon','base','bsc','arbitrum','optimism','avalanche'].map(chain => {
    const n=presets[chain]; return {id:`native_${chain}`,chain,symbol:n.symbol,name:n.name,contract:'',decimals:18,native:true};
  });

  let pending = new Map();
  let preview = null;
  let currentStatus = {exists:false,address:''};
  let safeTx = null;

  const toast = (message, type) => window.SinergyApp?.toast(message, type);
  const native = () => window.SinergyWalletNative;
  const openDialog = d => { if (!d) return; try { d.showModal(); } catch { d.setAttribute('open',''); } };
  const closeDialog = d => { if (!d) return; try { d.close(); } catch { d.removeAttribute('open'); } };

  function req(method, ...args) {
    return new Promise((resolve, reject) => {
      const bridge = native();
      if (!bridge || typeof bridge[method] !== 'function') return reject(new Error('Нативный wallet bridge недоступен. Установите Android APK v3.1.'));
      const id = `w_${Date.now()}_${Math.random().toString(16).slice(2)}`;
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error('Истекло время ожидания Android wallet core')); }, 90000);
      pending.set(id, {resolve, reject, timeout});
      try { bridge[method](id, ...args); }
      catch (error) { clearTimeout(timeout); pending.delete(id); reject(error); }
    });
  }

  function onNativeResult(id, ok, json) {
    const item = pending.get(id); if (!item) return;
    clearTimeout(item.timeout); pending.delete(id);
    let data; try { data = JSON.parse(json || '{}'); } catch { data = {response:json}; }
    if (ok) item.resolve(data); else item.reject(new Error(data.error || 'Wallet operation failed'));
  }

  function network() {
    const chainId=$('#walletChainId')?.value || '1';
    return {
      key: chainById[String(chainId)]?.key || 'custom',
      name: $('#walletNetworkName')?.value.trim() || 'Custom EVM',
      symbol: ($('#walletSymbol')?.value.trim() || 'ETH').toUpperCase(),
      chainId,
      rpcUrl: $('#walletRpcUrl')?.value.trim() || '',
      explorerApi: $('#walletExplorerApi')?.value.trim() || '',
      bundlerUrl: $('#walletBundlerUrl')?.value.trim() || '',
      entryPoint: $('#walletEntryPoint')?.value.trim() || ENTRYPOINT_V08
    };
  }
  const networkJson = value => JSON.stringify(value || network());

  function loadNetwork() {
    let value = presets.sepolia;
    try { value = {...value, ...JSON.parse(localStorage.getItem(store.network) || '{}')}; } catch {}
    fillNetwork(value);
    const preset=Object.values(presets).find(x=>String(x.chainId)===String(value.chainId));
    if(preset && $('#walletNetworkPreset')) $('#walletNetworkPreset').value=preset.key;
  }
  function fillNetwork(n) {
    $('#walletNetworkName').value=n.name||''; $('#walletSymbol').value=n.symbol||''; $('#walletChainId').value=n.chainId||'';
    $('#walletRpcUrl').value=n.rpcUrl||''; $('#walletExplorerApi').value=n.explorerApi||''; $('#walletBundlerUrl').value=n.bundlerUrl||''; $('#walletEntryPoint').value=n.entryPoint||ENTRYPOINT_V08;
    $('#walletNativeSymbol').textContent=n.symbol||'ETH'; $('#walletChainBadge').textContent=`CHAIN ${n.chainId||'?'}`;
  }
  function saveNetwork() { const n=network(); localStorage.setItem(store.network,JSON.stringify(n)); fillNetwork(n); return n; }

  function fmtAddress(a) { return a && a.length>18 ? `${a.slice(0,10)}…${a.slice(-8)}` : (a||'—'); }
  function fmtBalance(v) { const n=Number(v); return Number.isFinite(n) ? n.toLocaleString('ru-RU',{maximumFractionDigits:8}) : String(v??'—'); }
  function fmtJson(v) { return JSON.stringify(v,null,2); }
  function setBusy(button, busy, text='Выполняется…') { if(!button)return; if(busy){button.dataset.oldText=button.textContent;button.textContent=text;button.disabled=true}else{button.textContent=button.dataset.oldText||button.textContent;button.disabled=false} }

  function assets(){
    try{
      const saved=JSON.parse(localStorage.getItem(store.assets)||'null');
      if(Array.isArray(saved)&&saved.length)return saved;
    }catch{}
    localStorage.setItem(store.assets,JSON.stringify(nativeDefaults));
    return nativeDefaults;
  }
  function saveAssets(list){localStorage.setItem(store.assets,JSON.stringify(list));renderPortfolio()}
  function balanceCache(){try{return JSON.parse(localStorage.getItem(store.balances)||'{}')}catch{return{}}}
  function saveBalance(id,value){const c=balanceCache();c[id]={...value,updatedAt:new Date().toISOString()};localStorage.setItem(store.balances,JSON.stringify(c))}
  function renderPortfolio(){
    const list=assets(), cache=balanceCache(), active=network();
    $('#walletPortfolioTotal').textContent=`${list.length} активов · ${new Set(list.map(x=>x.chain)).size} сетей`;
    $('#walletAssetGrid').innerHTML=list.map(a=>{
      const n=presets[a.chain]||presets.custom,c=cache[a.id],isActive=String(n.chainId)===String(active.chainId);
      const balance=c?.balance??(isActive&&a.native&&currentStatus.balance!=null?currentStatus.balance:'—');
      return `<article class="wallet-asset-card ${isActive?'active':''}"><div class="wallet-asset-icon">${esc(a.symbol.slice(0,3))}</div><div><b>${esc(a.symbol)}</b><small>${esc(n.name)}${a.contract?` · ${esc(fmtAddress(a.contract))}`:' · native'}</small></div><strong>${esc(fmtBalance(balance))}</strong><button class="tiny" data-refresh-asset="${esc(a.id)}" title="Обновить">↻</button><button class="tiny danger" data-remove-asset="${esc(a.id)}" title="Удалить">×</button></article>`;
    }).join('') || '<p class="muted">Добавьте криптоактив.</p>';
  }
  async function refreshAsset(id){
    const a=assets().find(x=>x.id===id); if(!a)return;
    const n=presets[a.chain]; if(!n||!n.rpcUrl)return toast('Для актива не настроен RPC','error');
    if(!currentStatus.exists)return toast('Сначала создайте или импортируйте кошелёк','error');
    try{
      const r=await req('assetBalance',networkJson(n),a.contract||'',Number(a.decimals||18),a.symbol);
      saveBalance(a.id,r);renderPortfolio();toast(`${a.symbol}: ${fmtBalance(r.balance)}`);
    }catch(e){renderError(e)}
  }
  async function refreshActiveAssets(){
    const active=network();
    const list=assets().filter(a=>String((presets[a.chain]||{}).chainId)===String(active.chainId));
    for(const a of list){try{const r=await req('assetBalance',networkJson(active),a.contract||'',Number(a.decimals||18),a.symbol);saveBalance(a.id,r)}catch(e){console.warn(e)}}
    renderPortfolio();
  }

  async function refresh() {
    try {
      const status = await req('status'); currentStatus=status; renderStatus(status);
      if(status.exists && network().rpcUrl) {
        const state = await req('walletState', networkJson()); currentStatus={...status,...state}; renderStatus(currentStatus);
        await refreshActiveAssets();
      } else renderPortfolio();
    } catch(error) { renderError(error); renderPortfolio(); }
  }
  function renderStatus(s) {
    const exists=!!s.exists;
    $('#walletAddress').textContent=exists ? s.address : 'Кошелёк не создан';
    $('#walletCreate').classList.toggle('hidden',exists); $('#walletDelete').classList.toggle('hidden',!exists);
    $('#walletImport').classList.toggle('hidden',exists);
    $('#walletSecurityBadge').textContent=exists?(s.securityLevel||'KEYSTORE'):'LOCKED';
    $('#walletNavBadge').textContent=exists?'LIVE':'NEW';
    $('#walletNativeBalance').textContent=s.balance ?? '—'; $('#walletNativeSymbol').textContent=network().symbol;
    $('#walletIndexAddress').value ||= s.address||'';
    $('#walletStatusList').innerHTML=[
      ['Приватный ключ','НЕЭКСПОРТИРУЕМЫЙ'],['Источник',s.source||'—'],['HD path',s.hdPath||'—'],['Хранилище',s.securityLevel||'Android Keystore'],['StrongBox',s.strongBoxAvailable?'ДОСТУПЕН':'FALLBACK TEE/KEYSTORE'],['Подтверждение','БИОМЕТРИЯ / PIN'],['Nonce',s.nonce??'—']
    ].map(([k,v])=>`<p><span>${esc(k)}</span><b>${esc(v)}</b></p>`).join('');
    renderPortfolio();
  }
  function renderError(error) { toast(error.message,'error'); }

  function showPreview(p) {
    preview=p; const symbol=p.kind==='erc20'?p.tokenSymbol:(p.symbol||network().symbol);
    $('#walletPreviewBody').innerHTML=`<div class="wallet-preview-grid"><p><span>Тип</span><b>${esc(p.kind)}</b></p><p><span>Сеть</span><b>${esc(p.network)} · ${esc(p.chainId)}</b></p><p><span>Получатель</span><b>${esc(fmtAddress(p.recipient||p.to))}</b></p><p><span>Сумма</span><b>${esc(p.amount)} ${esc(symbol)}</b></p><p><span>Gas limit</span><b>${esc(p.gasLimit)}</b></p><p><span>Комиссия</span><b>≈ ${esc(p.fee)} ${esc(network().symbol)}</b></p><p><span>Nonce</span><b>${esc(p.nonce)}</b></p></div><p class="form-note">После нажатия Android покажет системное окно биометрии. Предпросмотр одноразовый и действует две минуты.</p>`;
    $('#walletPreviewCard').classList.remove('hidden'); $('#walletPreviewCard').scrollIntoView({behavior:'smooth',block:'center'});
  }
  function hidePreview() { preview=null; $('#walletPreviewCard').classList.add('hidden'); $('#walletPreviewBody').innerHTML=''; }

  function showMnemonic(mnemonic){
    const words=String(mnemonic||'').trim().split(/\s+/).filter(Boolean);
    $('#walletSeedGrid').innerHTML=words.map((w,i)=>`<div><span>${i+1}</span><b>${esc(w)}</b></div>`).join('');
    $('#walletSeedConfirmed').checked=false;$('#walletCloseBackup').disabled=true;
    openDialog($('#walletBackupModal'));
  }
  async function createWallet() {
    const b=$('#walletCreate');setBusy(b,true,'Создание…');
    try{const s=await req('createHdWallet');toast('Некастодиальный HD-кошелёк создан');renderStatus(s);if(s.mnemonic)showMnemonic(s.mnemonic);await refresh()}
    catch(e){renderError(e)}finally{setBusy(b,false)}
  }
  async function importWallet(e){
    e.preventDefault();const form=e.currentTarget,d=new FormData(form),b=e.submitter;setBusy(b,true,'Импорт…');
    try{
      const type=d.get('importType');
      const s=type==='privateKey'?await req('importPrivateKey',d.get('privateKey').trim()):await req('importMnemonic',d.get('mnemonic').trim(),d.get('passphrase')||'');
      form.reset();form.elements.importType.value='mnemonic';closeDialog($('#walletImportModal'));toast('Кошелёк импортирован и зашифрован Keystore');renderStatus(s);await refresh();
    }catch(x){renderError(x)}finally{setBusy(b,false)}
  }
  async function deleteWallet() { const phrase=prompt('Введите точно: УДАЛИТЬ КОШЕЛЁК');if(phrase===null)return;try{await req('deleteWallet',phrase);toast('Локальный ключ уничтожен');renderStatus({exists:false});hidePreview()}catch(e){renderError(e)} }
  async function prepareNativeSubmit(e) { e.preventDefault();if(!currentStatus.exists)return toast('Сначала создайте локальный кошелёк','error');const d=new FormData(e.currentTarget),b=e.submitter;setBusy(b,true);try{showPreview(await req('prepareNative',networkJson(),d.get('to').trim(),d.get('amount').trim()))}catch(x){renderError(x)}finally{setBusy(b,false)} }
  async function prepareTokenSubmit(e) { e.preventDefault();if(!currentStatus.exists)return toast('Сначала создайте локальный кошелёк','error');const d=new FormData(e.currentTarget),b=e.submitter;setBusy(b,true);try{showPreview(await req('prepareErc20',networkJson(),d.get('token').trim(),d.get('to').trim(),d.get('amount').trim(),Number(d.get('decimals')),d.get('symbol').trim()))}catch(x){renderError(x)}finally{setBusy(b,false)} }
  async function broadcast() { if(!preview)return;const b=$('#walletConfirmBroadcast');setBusy(b,true,'Подтвердите на Android…');try{const result=await req('broadcast',preview.previewId);toast(`Отправлено: ${result.txHash}`);$('#walletPreviewBody').innerHTML=`<div class="security-note"><b>BROADCAST</b><span>${esc(result.txHash)}</span></div>`;preview=null;await refresh()}catch(e){renderError(e);hidePreview()}finally{setBusy(b,false)} }

  async function indexAddress(e) { e?.preventDefault();const address=$('#walletIndexAddress').value.trim()||currentStatus.address;if(!address)return toast('Укажите адрес','error');const box=$('#walletIndexResult');box.innerHTML='<p class="muted">Индексация…</p>';try{const r=await req('indexAddress',networkJson(),address);const tx=(r.transactions||[]).slice(0,10),transfers=(r.tokenTransfers||[]).slice(0,10);box.innerHTML=`<div class="wallet-index-summary"><b>${esc(r.balance)} ${esc(network().symbol)}</b><span>nonce ${esc(r.nonce)} · ${esc(r.source)}</span></div><h4>ТРАНЗАКЦИИ</h4>${tx.length?tx.map(t=>`<p><span>${esc(t.method||t.tx_types?.[0]||'transfer')}</span><b>${esc(fmtAddress(t.hash||''))}</b></p>`).join(''):'<p class="muted">История отсутствует или indexer не настроен.</p>'}<h4>ТОКЕНЫ</h4>${transfers.length?transfers.map(t=>`<p><span>${esc(t.token?.symbol||'TOKEN')} · ${esc(t.type||'transfer')}</span><b>${esc(fmtAddress(t.transaction_hash||''))}</b></p>`).join(''):'<p class="muted">Переводы токенов не найдены.</p>'}`;}catch(x){box.innerHTML=`<p class="danger-text">${esc(x.message)}</p>`;renderError(x)} }

  async function bundlerCall() { const b=$('#walletBundlerCall');setBusy(b,true);try{const r=await req('bundlerCall',networkJson(),$('#walletBundlerMethod').value,$('#walletBundlerParams').value);$('#walletBundlerResult').textContent=fmtJson(r)}catch(e){$('#walletBundlerResult').textContent=e.message;renderError(e)}finally{setBusy(b,false)} }
  async function passkeyCreate() { try{const r=await req('createPasskey',$('#walletPasskeyCreateJson').value.trim());$('#walletBundlerResult').textContent='PASSKEY REGISTRATION RESPONSE\n'+fmtJson(r);toast('Passkey создан. Отправьте response на RP-сервер для проверки.')}catch(e){renderError(e)} }
  async function passkeyAuth() { try{const r=await req('authenticatePasskey',$('#walletPasskeyAuthJson').value.trim());$('#walletBundlerResult').textContent='PASSKEY AUTH RESPONSE\n'+fmtJson(r);toast('Passkey подтверждён. Сервер должен проверить assertion.')}catch(e){renderError(e)} }
  async function walletConnect(e) { e.preventDefault();try{await req('openWalletConnect',$('#walletConnectUri').value.trim());toast('WalletConnect URI передан внешнему кошельку')}catch(x){renderError(x)} }

  function guardians() { try{return JSON.parse(localStorage.getItem(store.guardians)||'[]')}catch{return[]} }
  function saveGuardians(v){localStorage.setItem(store.guardians,JSON.stringify(v));renderGuardians()}
  function renderGuardians(){const list=guardians();$('#guardianList').innerHTML=list.length?list.map((g,i)=>`<p class="guardian-row"><span><b>${esc(g.label||'Guardian')}</b><small>${esc(fmtAddress(g.address))}</small></span><button class="tiny danger" data-remove-guardian="${i}">×</button></p>`).join(''):'<p class="muted">Guardian-адреса не добавлены.</p>'}
  function addGuardian(e){e.preventDefault();const d=new FormData(e.currentTarget),address=d.get('address').trim();if(!/^0x[0-9a-fA-F]{40}$/.test(address))return toast('Некорректный guardian address','error');const v=guardians();if(v.some(x=>x.address.toLowerCase()===address.toLowerCase()))return toast('Guardian уже добавлен','error');v.push({address:address.toLowerCase(),label:d.get('label').trim()||'Guardian',createdAt:new Date().toISOString()});saveGuardians(v);e.currentTarget.reset();toast('Guardian добавлен в recovery policy')}

  async function loadSafe(){const address=$('#safeAddress').value.trim();try{const info=await req('safeInfo',networkJson(),address);$('#safeInfo').innerHTML=`<div class="safe-summary"><strong>${esc(fmtAddress(info.address))}</strong><span>threshold ${esc(info.threshold)} / ${info.owners.length} · nonce ${esc(info.nonce)}</span></div><div class="guardian-list">${info.owners.map(o=>`<p><span>OWNER</span><b>${esc(fmtAddress(o))}</b></p>`).join('')}</div>`;$('#safeTxForm [name=nonce]').value=info.nonce;toast('Казначейство прочитано напрямую из контракта')}catch(e){renderError(e)} }
  async function safeHashSubmit(e){e.preventDefault();const d=new FormData(e.currentTarget),tx={to:d.get('to').trim(),valueWei:d.get('valueWei').trim()||'0',data:d.get('data').trim()||'0x',operation:0,safeTxGas:'0',baseGas:'0',gasPrice:'0',gasToken:'0x0000000000000000000000000000000000000000',refundReceiver:'0x0000000000000000000000000000000000000000',nonce:d.get('nonce').trim()};try{safeTx=await req('safeTransactionHash',networkJson(),$('#safeAddress').value.trim(),JSON.stringify(tx));$('#safeTxResult').textContent=fmtJson(safeTx);toast('SafeTxHash получен вызовом getTransactionHash')}catch(x){renderError(x)} }
  async function signSafe(){if(!safeTx)return toast('Сначала получите SafeTxHash','error');try{const sig=await req('signDigest',safeTx.safeTxHash,'Подпись семейного/командного казначейства');let signatures;try{signatures=JSON.parse($('#safeSignatures').value||'[]')}catch{signatures=[]}signatures=signatures.filter(x=>String(x.owner).toLowerCase()!==String(sig.address).toLowerCase());signatures.push({owner:sig.address,signature:sig.signature});$('#safeSignatures').value=fmtJson(signatures);toast('Локальная подпись добавлена')}catch(e){renderError(e)} }
  async function executeSafe(){if(!safeTx)return toast('Сначала получите SafeTxHash','error');let signatures;try{signatures=JSON.parse($('#safeSignatures').value||'[]')}catch{return toast('Некорректный JSON подписей','error')}try{showPreview(await req('prepareSafeExecution',networkJson(),JSON.stringify(safeTx),JSON.stringify(signatures)))}catch(e){renderError(e)} }

  function addAsset(e){
    e.preventDefault();const d=new FormData(e.currentTarget),chain=d.get('chain'),symbol=d.get('symbol').trim().toUpperCase(),contract=d.get('contract').trim(),decimals=Number(d.get('decimals'));
    if(!presets[chain])return toast('Выберите сеть','error');
    if(contract&&!/^0x[0-9a-fA-F]{40}$/.test(contract))return toast('Некорректный ERC-20 контракт','error');
    const list=assets();
    if(list.some(a=>a.chain===chain&&String(a.contract).toLowerCase()===contract.toLowerCase()&&a.symbol===symbol))return toast('Актив уже добавлен','error');
    list.push({id:`asset_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,chain,symbol,name:symbol,contract,decimals,native:!contract});
    saveAssets(list);e.currentTarget.reset();closeDialog($('#walletAssetModal'));toast('Актив добавлен в портфель');
  }

  function bind(){
    $('#walletNetworkPreset').addEventListener('change',e=>fillNetwork(presets[e.target.value]||presets.custom));
    $('#walletNetworkForm').addEventListener('submit',e=>{e.preventDefault();saveNetwork();toast('Сеть сохранена');refresh()});
    $('#walletCreate').addEventListener('click',createWallet);$('#walletDelete').addEventListener('click',deleteWallet);$('#walletRefresh').addEventListener('click',refresh);
    $('#walletImportForm').addEventListener('submit',importWallet);$('#walletAssetForm').addEventListener('submit',addAsset);
    $('#walletAddAsset').addEventListener('click',()=>openDialog($('#walletAssetModal')));
    $('#walletSeedConfirmed').addEventListener('change',e=>$('#walletCloseBackup').disabled=!e.target.checked);
    $('#walletCloseBackup').addEventListener('click',()=>{if(!$('#walletSeedConfirmed').checked)return;$('#walletSeedGrid').textContent='';closeDialog($('#walletBackupModal'))});
    $$('[data-wallet-import-type]').forEach(b=>b.addEventListener('click',()=>{const type=b.dataset.walletImportType;$$('[data-wallet-import-type]').forEach(x=>x.classList.toggle('active',x===b));$('#walletImportForm [name=importType]').value=type;$$('.wallet-import-mnemonic').forEach(x=>x.classList.toggle('hidden',type!=='mnemonic'));$$('.wallet-import-private').forEach(x=>x.classList.toggle('hidden',type!=='privateKey'))}));
    $('#walletCopyAddress').addEventListener('click',async()=>{if(!currentStatus.address)return;try{await navigator.clipboard.writeText(currentStatus.address);toast('Адрес скопирован')}catch{toast(currentStatus.address)}});
    $('#walletNativeSend').addEventListener('submit',prepareNativeSubmit);$('#walletTokenSend').addEventListener('submit',prepareTokenSubmit);$('#walletConfirmBroadcast').addEventListener('click',broadcast);$('#walletCancelPreview').addEventListener('click',hidePreview);
    $('#walletIndexForm').addEventListener('submit',indexAddress);$('#walletConnectForm').addEventListener('submit',walletConnect);$('#walletBundlerCall').addEventListener('click',bundlerCall);
    $('#walletPasskeyCreate').addEventListener('click',passkeyCreate);$('#walletPasskeyAuth').addEventListener('click',passkeyAuth);$('#guardianForm').addEventListener('submit',addGuardian);
    $('#safeLoad').addEventListener('click',loadSafe);$('#safeTxForm').addEventListener('submit',safeHashSubmit);$('#safeSignLocal').addEventListener('click',signSafe);$('#safeExecute').addEventListener('click',executeSafe);
    document.addEventListener('click',e=>{const b=e.target.closest('[data-remove-guardian]');if(b){const v=guardians();v.splice(Number(b.dataset.removeGuardian),1);saveGuardians(v)}});
    document.addEventListener('click',e=>{const b=e.target.closest('[data-refresh-asset]');if(b)refreshAsset(b.dataset.refreshAsset)});
    document.addEventListener('click',e=>{const b=e.target.closest('[data-remove-asset]');if(b){const a=assets().find(x=>x.id===b.dataset.removeAsset);if(a?.native&&nativeDefaults.some(x=>x.id===a.id))return toast('Базовый сетевой актив нельзя удалить','error');saveAssets(assets().filter(x=>x.id!==b.dataset.removeAsset))}});
    document.addEventListener('click',e=>{if(e.target.closest('[data-route="wallet"]'))setTimeout(refresh,50)});
  }
  function init(){loadNetwork();renderGuardians();renderPortfolio();bind();let caps={};try{caps=JSON.parse(native()?.capabilities?.()||'{}')}catch{};if(!caps.localSigner){$('#walletSecurityBadge').textContent='WEB PREVIEW';}refresh()}

  window.SinergyWallet={onNativeResult,refresh,getNetwork:network};
  document.addEventListener('DOMContentLoaded',init);
})();
