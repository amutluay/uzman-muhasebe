// SMM salt okunur hesaplama çekirdeği. Miktarlar milyonda bir birim, para kuruştur.
const SMM_SCALE = 1000000;
function smmNumber(value){
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const text = String(value ?? '').trim().replace(/\s|\u00a0/g,'');
  if (!text) return 0;
  if (!/^[+-]?\d+(?:[.,]\d+)*$/.test(text)) return NaN;
  const normalized = text.includes(',') && (!text.includes('.') || text.lastIndexOf(',') > text.lastIndexOf('.'))
    ? text.replace(/\./g,'').replace(',','.') : text.replace(/,/g,'');
  return Number(normalized);
}
function smmScaled(value, scale){
  const n = smmNumber(value), result = Math.round(n*scale);
  if (!Number.isFinite(n) || !Number.isSafeInteger(result)) throw new Error('Geçersiz veya hesaplama sınırını aşan sayı.');
  return result;
}
function smmAdd(a,b){
  const value = a+b;
  if (!Number.isSafeInteger(value)) throw new Error('Toplam hesaplama sınırını aşıyor.');
  return value;
}
function smmProportion(amount,quantity,total){
  if (!(total > 0) || quantity < 0 || amount < 0) throw new Error('Geçersiz maliyet oranı.');
  const numerator = BigInt(amount)*BigInt(quantity), denominator = BigInt(total);
  const value = Number((numerator*2n+denominator)/(denominator*2n));
  if (!Number.isSafeInteger(value)) throw new Error('Maliyet hesaplama sınırını aşıyor.');
  return value;
}
function smmDate(value){
  const text = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text+'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === text;
}
function smmCancelled(voucher){
  return voucher.cancelled === true || voucher.canceled === true || voucher.isCancelled === true || voucher.iptal === true ||
    ['cancelled','canceled','iptal','void'].includes(String(voucher.status || '').toLowerCase());
}
function smmProductKey(code,config){
  return String(config.productMap?.[code] ?? (code.includes('.') ? code.slice(code.indexOf('.')+1) : 'ANA')).trim();
}
function smmValidateConfig(config,accounts){
  if (!String(config.name || '').trim()) throw new Error('Stok kartı adını girin.');
  if (!['perpetual','periodic'].includes(config.inventory) || !['FIFO','LIFO','AOM'].includes(config.valuation)) throw new Error('Envanter ve stok değerleme yöntemlerini seçin.');
  if (!['history','voucher','manual','previous'].includes(config.openingMode || 'history')) throw new Error('Dönem başı stok kaynağı geçersiz.');
  if (config.from && !smmDate(config.from) || config.to && !smmDate(config.to) || config.from && config.to && config.from > config.to) throw new Error('Başlangıç ve bitiş tarihlerini kontrol edin.');
  if (!['debit','credit'].includes(config.inputSide) || !['debit','credit'].includes(config.outputSide)) throw new Error('Kayıt yönünü seçin.');
  const incoming = [...new Set(config.inputAccounts || [])], outgoing = [...new Set(config.outputAccounts || [])];
  if (!incoming.length || !outgoing.length) throw new Error('En az bir stok giriş ve stok çıkış hesabı seçin.');
  const plan = new Set(accounts.map(account => account.code));
  for (const code of [...incoming,...outgoing]) if (!plan.has(code)) throw new Error(`${code} hesabı hesap planında bulunamadı.`);
  if (incoming.some(code => outgoing.includes(code))) throw new Error('Aynı hesap giriş ve çıkış listelerinde birlikte seçilemez; fiziksel hareketi tek kaynaktan izleyin.');
  const products = new Set([...incoming,...outgoing].map(code => smmProductKey(code,config)));
  if (products.has('') || products.size !== 1) throw new Error('Farklı yardımcı hesaplar aynı stok kartında birleştirilemez. Her mal için aynı yardımcı koda sahip giriş ve çıkış hesaplarını seçip ayrı stok kartı oluşturun.');
  return { incoming:new Set(incoming),outgoing:new Set(outgoing),product:[...products][0] };
}
function smmReadMovements(config,vouchers,selection){
  const movements = [], issues = [], controls = [], seenPhysical = new Map();
  const issue = (message,row,severity='error') => issues.push({message,severity,id:row?.id,key:row?.key});
  const skippedOpening = new Set(config.openingVoucherKeys || []);
  vouchers.forEach((voucher,voucherIndex) => {
    if (smmCancelled(voucher)) return;
    const date = ymd(voucher.date), key = date+'|'+String(voucher.no);
    if(config.onlyVoucherKeys && !config.onlyVoucherKeys.includes(key)) return;
    if (config.to && date > config.to) return;
    if ((config.openingMode || 'history') !== 'history' && config.from && date < config.from) return;
    if ((config.openingMode || 'history') !== 'history' && skippedOpening.has(key)) return;
    (voucher.lines || []).forEach((line,lineIndex) => {
      const code = String(line.account || '');
      const kind = selection.incoming.has(code) ? 'in' : selection.outgoing.has(code) ? 'out' : null;
      if (!kind) return;
      const side=kind === 'in' ? config.inputSide : config.outputSide;
      const otherSide=side === 'debit' ? 'credit' : 'debit';
      const selectedAmount=smmNumber(line[side]),otherAmount=smmNumber(line[otherSide]);
      // Yalnız seçilen yön izlenir. Örneğin 153/Borç seçiliyken SMM fişinin
      // 153/Alacak satırı yeni stok hareketi veya hesaplama hatası değildir.
      if(selectedAmount===0 && Number.isFinite(otherAmount) && otherAmount!==0) return;
      const row = {id:`${key}|${voucherIndex}|${lineIndex}`,key,date,no:String(voucher.no),code,kind,lineIndex,voucherIndex,createdAt:Date.parse(voucher.createdAt || ''),desc:String(line.desc || voucher.desc || ''),physicalId:line.stockMovementId || null};
      const override = config.overrides?.[row.id] || 'auto';
      controls.push({...row,override,rawQuantity:line.quantity,rawAmount:line[kind === 'in' ? config.inputSide : config.outputSide]});
      if (override === 'ignore'){issue(`${code} satırı kullanıcı seçimiyle hariç tutuldu.`,row,'info');return;}
      if (!smmDate(date)){issue('Hareket tarihi geçersiz.',row);return;}
      let q,amount,opposite;
      try {
        q=smmScaled(line.quantity,SMM_SCALE);
        amount=smmScaled(line[side],100);opposite=smmScaled(line[otherSide],100);
      } catch {issue(`${code} satırında miktar veya tutar geçersiz.`,row);return;}
      // Seçilen yöndeki gerçek hareketler için doğrulamalar korunur.
      if (amount <= 0 || opposite !== 0 || q <= 0){
        issue(`${code}: miktarsız/sıfır, negatif, ters yönlü veya çift taraflı hareket. İade, iskonto ve maliyet düzeltmesi normal alış/satış olarak değerlenmedi.`,row);return;
      }
      if (override === 'auto' && (/iade|iskonto|maliyet düzelt|indirim/i.test(row.desc) || /^61\d/.test(code) || line.returnOf || line.isReturn)){
        issue(`${code}: olası iade/iskonto veya maliyet düzeltmesi. Kaynağı doğrulanamadığından dahil edilmedi; ilgili fişi kontrol edin.`,row);return;
      }
      const nature = kind === 'in' ? 'purchase' : override === 'sale' ? 'sale' : override === 'other' ? 'other' : config.outputNature === 'sale' ? 'sale' : config.outputNature === 'other' ? 'other' : /^60[012](?:\.|$)/.test(code) ? 'sale' : 'unknown';
      if (nature === 'unknown') issue(`${code}: çıkışın satış olup olmadığı belirlenemedi. Hareket Kontrolleri bölümünden sınıflandırın.`,row,'warning');
      Object.assign(row,{q,amount,nature,distinct:override === 'distinct'});
      if (row.physicalId){
        const prior=seenPhysical.get(row.physicalId);
        if (prior){
          const conflict=prior.kind!==row.kind || prior.q!==row.q || prior.amount!==row.amount;
          issue(conflict?'Aynı fiziksel hareket kimliğinde çelişen yön, miktar veya tutar var. Kaynak fiş kontrol edilmelidir.':'Aynı fiziksel hareket kimliği ikinci kez seçildi; mükerrer satır dahil edilmedi.',row,conflict?'error':'warning');return;
        }
        seenPhysical.set(row.physicalId,row);
      }
      movements.push(row);
    });
  });
  const candidates = new Map();
  for (const row of movements){
    const key=row.key+'|'+row.kind+'|'+row.q;
    if (!candidates.has(key)) candidates.set(key,[]);
    candidates.get(key).push(row);
  }
  for (const rows of candidates.values()){
    if (new Set(rows.map(row=>row.code)).size > 1 && rows.some(row=>!row.distinct)){
      issue('Aynı fişte farklı hesaplarda aynı miktar var; tek fiziksel hareket mükerrer seçilmiş olabilir. Fazla satırı hariç tutun veya her birini bağımsız hareket olarak doğrulayın.',rows[0]);
    }
  }
  movements.sort((a,b) => a.date.localeCompare(b.date) || ((Number.isFinite(a.createdAt)?a.createdAt:0)-(Number.isFinite(b.createdAt)?b.createdAt:0)) || toVoucherNoNum(a.no)-toVoucherNoNum(b.no) || a.voucherIndex-b.voucherIndex || a.lineIndex-b.lineIndex);
  return {movements,issues,controls};
}
function smmTakeLayers(layers,q,method){
  const taken=[];
  let remaining=q;
  while (remaining > 0){
    const index=method === 'LIFO' ? layers.length-1 : 0, layer=layers[index];
    if (!layer) throw new Error('Çıkışı karşılayacak stok katmanı yok.');
    const used=Math.min(layer.q,remaining), value=used === layer.q ? layer.value : smmProportion(layer.value,used,layer.q);
    taken.push({...layer,q:used,value});
    layer.q-=used;layer.value-=value;remaining-=used;
    if (!layer.q) layers.splice(index,1);
  }
  return {layers:taken,value:taken.reduce((sum,layer)=>smmAdd(sum,layer.value),0)};
}
function smmLayerTotals(layers){
  return layers.reduce((sum,layer)=>({q:smmAdd(sum.q,layer.q),value:smmAdd(sum.value,layer.value)}),{q:0,value:0});
}
function smmAddLayer(layers,layer,method){
  if (method === 'AOM' && layers.length){
    layers[0].q=smmAdd(layers[0].q,layer.q);layers[0].value=smmAdd(layers[0].value,layer.value);
    layers[0].source='Ağırlıklı ortalama';
  } else layers.push({...layer});
}
function smmRunPerpetual(movements,opening,method,issues){
  const layers=opening.map(layer=>({...layer})), rows=[];
  let q=smmLayerTotals(layers).q,valid=true,saleCost=0,totalOutCost=0,unknown=false;
  for (const row of movements){
    let cost=null,used=[];
    if (row.kind === 'in'){
      q=smmAdd(q,row.q);
      if (valid) smmAddLayer(layers,{q:row.q,value:row.amount,source:`Fiş ${row.no} · ${row.date}`,sourceId:row.id},method);
    } else {
      q=smmAdd(q,-row.q);
      if (q < 0){
        issues.push({severity:'error',message:'Stok miktarı negatife düştü. Bu çıkış ve sonraki hareketler için güvenilir maliyet üretilemedi.',id:row.id,key:row.key});valid=false;
      }
      if (valid){
        const result=smmTakeLayers(layers,row.q,method);cost=result.value;used=result.layers;
        totalOutCost=smmAdd(totalOutCost,cost);
        if (row.nature === 'sale') saleCost=smmAdd(saleCost,cost);
      }
      if (row.nature === 'unknown') unknown=true;
    }
    rows.push({...row,cost,usedLayers:used,balanceQ:q,balanceValue:valid?smmLayerTotals(layers).value:null,balanceLayers:valid?layers.map(layer=>({...layer})):[]});
  }
  return {rows,layers:valid?layers:[],q,value:valid?smmLayerTotals(layers).value:null,totalOutCost:valid?totalOutCost:null,saleCost:valid && !unknown?saleCost:null,valid};
}
function calculateSMM(config,{vouchers=DB.vouchers,accounts=getAllAccountsFlat()}={}){
  const selection=smmValidateConfig(config,accounts);
  const {movements,issues,controls}=smmReadMovements(config,vouchers,selection);
  let opening=[];
  const openingMode=config.openingMode || 'history';
  if (openingMode === 'history' && config.from){
    const before=movements.filter(row=>row.date < config.from);
    const prior=smmRunPerpetual(before,[],config.valuation,issues);
    opening=prior.layers;
    if (!prior.valid) issues.push({severity:'error',message:'Önceki hareketlerden güvenilir dönem başı stok oluşturulamadı.'});
  } else if (openingMode !== 'history'){
    if (!config.from) throw new Error('Elle/önceki karttan açılış için başlangıç tarihi girin.');
    if (openingMode === 'voucher'){
      if(!config.openingVoucherKeys?.length) throw new Error('Açılış olarak kullanılacak fişleri seçin.');
      const sourceVouchers=vouchers.filter(voucher=>config.openingVoucherKeys.includes(ymd(voucher.date)+'|'+String(voucher.no)));
      if(sourceVouchers.length!==config.openingVoucherKeys.length || sourceVouchers.some(voucher=>ymd(voucher.date)>config.from || smmCancelled(voucher))) throw new Error('Açılış fişleri mevcut, iptal edilmemiş ve başlangıç tarihinde veya öncesinde olmalıdır.');
      const source=smmReadMovements({...config,openingMode:'history',from:'',to:config.from,onlyVoucherKeys:config.openingVoucherKeys},vouchers,selection);
      issues.push(...source.issues);controls.unshift(...source.controls);
      if(source.movements.some(row=>row.kind!=='in')) throw new Error('Açılış fişleri seçilen mal için yalnız stok girişi içermelidir.');
      opening=source.movements.map(row=>({q:row.q,value:row.amount,source:`Açılış fişi ${row.no} · ${row.date}`,sourceId:row.id}));
      if(!opening.length) throw new Error('Seçilen açılış fişlerinde geçerli stok giriş satırı bulunamadı.');
    } else if (openingMode === 'previous'){
      if (!config.previous || config.previous.product !== selection.product || config.previous.signature !== smmAccountSignature(config) || !config.previous.to || config.previous.to >= config.from) throw new Error('Önceki kartın malı/hesapları aynı olmalı ve bitiş tarihi yeni başlangıçtan önce olmalıdır.');
      const next=new Date(config.previous.to+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);
      if(next.toISOString().slice(0,10)!==config.from) throw new Error('Katman aktarımında başlangıç tarihi önceki kartın bitişini izleyen gün olmalıdır; aradaki hareketler atlanamaz.');
      opening=config.previous.layers.map(layer=>({...layer}));
    } else {
      if (!config.openingConfirmed && !config.openingVoucherKeys?.length) throw new Error('Elle açılışın fişlerde ayrıca bulunmadığını doğrulayın veya açılışta kullanılan fişleri seçin.');
      opening=(config.openingLayers || []).map((layer,index)=>({q:smmScaled(layer.quantity,SMM_SCALE),value:smmScaled(layer.amount,100),source:'Elle açılış '+(index+1),sourceId:'manual-'+index}));
      if (opening.some(layer=>layer.q<=0 || layer.value<0)) throw new Error('Açılış katmanlarında miktar pozitif, tutar sıfır veya pozitif olmalıdır.');
    }
    if (config.valuation === 'AOM' && opening.length) opening=[{...smmLayerTotals(opening),source:'Dönem başı ortalama'}];
  }
  const period=movements.filter(row=>(!config.from || row.date>=config.from));
  const openingTotal=smmLayerTotals(opening);
  const inputs=period.filter(row=>row.kind==='in'),outputs=period.filter(row=>row.kind==='out');
  const inputQ=inputs.reduce((sum,row)=>smmAdd(sum,row.q),0),inputValue=inputs.reduce((sum,row)=>smmAdd(sum,row.amount),0),outputQ=outputs.reduce((sum,row)=>smmAdd(sum,row.q),0);
  let report;
  if (config.inventory === 'perpetual') report=smmRunPerpetual(period,opening,config.valuation,issues);
  else {
    let q=openingTotal.q;
    const rows=period.map(row=>{
      q=smmAdd(q,row.kind==='in'?row.q:-row.q);
      if(q<0) issues.push({severity:'error',message:'İşlem tarihinde kaydi stok negatif. Kayıt sırası/miktarlar kontrol edilmelidir.',id:row.id,key:row.key});
      return {...row,cost:null,usedLayers:[],balanceQ:q,balanceValue:null,balanceLayers:[]};
    });
    const availableQ=smmAdd(openingTotal.q,inputQ),availableValue=smmAdd(openingTotal.value,inputValue);
    const physical=config.physicalQuantity !== '' && config.physicalQuantity != null;
    const endingQ=physical?smmScaled(config.physicalQuantity,SMM_SCALE):q;
    if(endingQ<0 || endingQ>availableQ) throw new Error('Dönem sonu stok miktarı sıfır ile kullanılabilir toplam stok arasında olmalıdır.');
    let layers,value;
    if (config.valuation === 'AOM'){
      value=availableQ?smmProportion(availableValue,endingQ,availableQ):0;
      layers=endingQ?[{q:endingQ,value,source:'Dönemsel ağırlıklı ortalama'}]:[];
    } else {
      const all=[...opening,...inputs.map(row=>({q:row.q,value:row.amount,source:`Fiş ${row.no} · ${row.date}`,sourceId:row.id}))].map(layer=>({...layer}));
      const selected=smmTakeLayers(all,endingQ,config.valuation==='FIFO'?'LIFO':'FIFO');
      // Dönem sonu seçimi yeni katmandan başlasa da taşınan katmanların sırası eskiden yeniye kalır.
      layers=config.valuation==='FIFO'?selected.layers.reverse():selected.layers;value=selected.value;
    }
    const difference=endingQ-q,totalOutCost=availableValue-value;
    const onlySales=outputs.every(row=>row.nature==='sale');
    report={rows,layers,q:endingQ,value,totalOutCost,saleCost:onlySales && difference===0?totalOutCost:null,valid:true,difference,physical,bookQ:q};
    if(!physical) issues.push({severity:'info',message:'Dönem sonu değerlemesi kaydi stok miktarına dayanan tahmindir.'});
    if(difference) issues.push({severity:'warning',message:'Fiili ve kaydi stok farklıdır. Sayım farkı ayrıca gösterildi; toplam çıkış maliyetinin tamamı SMM olarak kabul edilmedi.'});
    if(!onlySales) issues.push({severity:'warning',message:'Satış dışı veya sınıflandırılmamış çıkış var. Aralıklı yöntemde satış maliyeti ayrı hesaplanamadığından SMM kesinleştirilmedi.'});
  }
  const reliable=!issues.some(issue=>issue.severity==='error');
  if(!reliable){report.value=null;report.saleCost=null;report.totalOutCost=null;report.layers=[];report.rows=report.rows.map(row=>({...row,cost:null,balanceValue:null,usedLayers:[],balanceLayers:[]}));}
  return {...report,reliable,issues,controls,product:selection.product,config:JSON.parse(JSON.stringify(config)),opening:opening.map(layer=>({...layer})),openingQ:openingTotal.q,openingValue:openingTotal.value,inputQ,inputValue,outputQ,bookQ:smmAdd(smmAdd(openingTotal.q,inputQ),-outputQ),difference:report.difference||0,hasMovements:period.length>0 || opening.length>0};
}
function smmAccountSignature(config){
  return JSON.stringify([[...(config.inputAccounts||[])].sort(),config.inputSide,[...(config.outputAccounts||[])].sort(),config.outputSide]);
}
