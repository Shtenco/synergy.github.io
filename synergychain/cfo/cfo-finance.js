(()=>{'use strict';
 const round=(value,digits=2)=>{const factor=10**digits;return Math.round((Number(value)||0)*factor)/factor};
 const num=value=>{const n=Number(value);return Number.isFinite(n)?n:0};
 const sum=items=>items.reduce((total,item)=>total+num(item),0);
 const median=values=>{if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b),middle=Math.floor(sorted.length/2);return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2};
 const avg=values=>values.length?sum(values)/values.length:0;
 const std=values=>{if(values.length<2)return 0;const mean=avg(values);return Math.sqrt(sum(values.map(value=>(value-mean)**2))/(values.length-1))};
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,num(value)));
 const pad=value=>String(value).padStart(2,'0');
 const fmt=(value,currency='')=>{try{return new Intl.NumberFormat('ru-RU',{style:currency?'currency':'decimal',currency:currency||undefined,maximumFractionDigits:2}).format(num(value))}catch{return new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(num(value))+' '+(currency||'')}};

 const CATEGORIES=[
  ['Зарплата',/зарплат|salary|payroll|аванс|выплат[аы] сотруд|дивиденд|dividend|процент[ы]? по вклад/i],
  ['Продукты',/продукт|супермаркет|магнит|пятёроч|пятероч|перекрёст|перекрест|лента|ашан|вкусвилл|самокат|spar|food|grocery|атак|дикси/i],
  ['Рестораны',/кафе|ресторан|бар|кофе|coffee|cafe|restaurant|доставка еды|яндекс еда|delivery|фастфуд|бургер|пицц/i],
  ['Транспорт',/такси|taxi|яндекс го|uber|метро|транспорт|бензин|азс|заправк|парковк|каршеринг|жд|авиа|билет/i],
  ['Аренда',/аренд|rent|наём|наем|квартплат|квартир|офис|помещен/i],
  ['ЖКХ',/жкх|коммунал|электр|газоснаб|водоснаб|отоплен|энергосбыт|управляющ|домофон/i],
  ['Связь',/связ|мтс|билайн|мегафон|теле2|t2|интернет|мобильн|telecom|хостинг|домен/i],
  ['Маркетинг',/реклам|маркетинг|advert|ads|таргет|яндекс директ|google ads|facebook|instagram|vk ads|smm|seo|продвижен/i],
  ['Подписки',/подписк|subscription|netflix|spotify|apple|google one|yandex plus|яндекс плюс|chatgpt|openai|notion|adobe/i],
  ['Налоги',/налог|tax|ндфл|ндс|фнс|штраф|пеня|пошлин/i],
  ['Комиссии',/комисс|fee|обслуживан|банк[а]? услуг/i],
  ['Переводы',/перевод|transfer|сбп|p2p|внутрибанк/i],
  ['Оборудование',/оборудован|техник|компьютер|ноутбук|сервер|монитор|принтер|электроник/i],
  ['Медицина',/медиц|аптек|клиник|больниц|стоматолог|health|doctor/i],
  ['Образование',/образован|курс|обучен|школ|университет|book|книг/i],
  ['Путешествия',/отел|hotel|booking|airbnb|туризм|путешеств|отпуск|виза/i],
  ['Развлечения',/кино|театр|концерт|развлечен|игр|steam|spotify|netflix|подписк/i]
 ];
 function classify(text){
  const value=String(text||'');
  for(const [category,pattern] of CATEGORIES)if(pattern.test(value))return category;
  return 'Прочее';
 }
 function detectCurrency(text){
  const value=String(text||'').toUpperCase();
  if(/₽|RUB|RUR|РУБ/.test(value))return 'RUB';
  if(/₸|KZT|ТЕНГЕ/.test(value))return 'KZT';
  if(/€|EUR|ЕВРО/.test(value))return 'EUR';
  if(/\$|USD|ДОЛЛАР/.test(value))return 'USD';
  if(/£|GBP/.test(value))return 'GBP';
  if(/₾|GEL|ЛАРИ/.test(value))return 'GEL';
  return '';
 }
 function detectBank(text){
  const value=String(text||'');
  if(/сбер|sber/i.test(value))return 'Сбербанк';
  if(/тинькоф|tinkoff|т-банк|tbank/i.test(value))return 'Т-Банк';
  if(/альфа|alfa/i.test(value))return 'Альфа-Банк';
  if(/втб|vtb/i.test(value))return 'ВТБ';
  if(/райффайзен|raiffeisen/i.test(value))return 'Райффайзен';
  if(/газпромбанк|gazprombank/i.test(value))return 'Газпромбанк';
  if(/озон|ozon/i.test(value))return 'Ozon Bank';
  if(/яндекс|yandex/i.test(value))return 'Яндекс Банк';
  if(/synergy.github.io/synergychain/kaspi|каспи/i.test(value))return 'Kaspi';
  if(/synergy.github.io/synergychain/halyk|халык/i.test(value))return 'Halyk';
  return '';
 }
 function parseAmount(raw){
  if(typeof raw==='number')return Number.isFinite(raw)?raw:null;
  let text=String(raw??'').trim();
  if(!text)return null;
  let negative=false;
  if(/^\(.*\)$/.test(text)){negative=true;text=text.slice(1,-1)}
  text=text.replace(/[^\d,.\-]/g,'');
  if(!/[\d]/.test(text))return null;
  const dashes=(text.match(/synergy.github.io/synergychain/-/g)||[]).length;
  if(dashes>1)text=text.replace(/synergy.github.io/synergychain/-/g,'');
  if(text.endsWith('-')){negative=true;text=text.slice(0,-1)}
  if(text.includes(',')&&text.includes('.')){
    if(text.lastIndexOf(',')>text.lastIndexOf('.'))text=text.replace(/\./g,'').replace(',','.');
    else text=text.replace(/,/g,'');
  }else if(text.includes(',')){
    const parts=text.split(',');
    text=parts.length===2&&parts[1].length<=2?parts[0]+'.'+parts[1]:text.replace(/,/g,'');
  }
  if((text.match(/\./g)||[]).length>1){
    const parts=text.split('.');
    if(parts.slice(1).every(part=>part.length===3))text=parts.join('');
  }
  const value=Number(text);
  if(!Number.isFinite(value))return null;
  return negative?-Math.abs(value):value;
 }
 function isoDate(raw){
  if(raw instanceof Date&&!Number.isNaN(raw.getTime()))return raw.toISOString().slice(0,10);
  if(typeof raw==='number'&&raw>20000&&raw<80000){const date=new Date(Date.UTC(1899,11,30)+Math.floor(raw)*86400000);return date.toISOString().slice(0,10)}
  const text=String(raw??'').trim();
  if(!text)return '';
  let match=text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(match)return `${match[1]}-${match[2]}-${match[3]}`;
  match=text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if(match){let year=Number(match[3]);if(year<100)year+=2000;const day=Number(match[1]),month=Number(match[2]);if(day>=1&&day<=31&&month>=1&&month<=12)return `${year}-${pad(month)}-${pad(day)}`}
  const parsed=new Date(text);
  return Number.isNaN(parsed.getTime())?'':parsed.toISOString().slice(0,10);
 }
 const HEADERS={
  date:/дата|date|период|transaction date|дата операции|дата проводки/i,
  description:/описани|назначени|description|memo|наименование|контрагент|counterparty|детали|комментар/i,
  amount:/сумм|amount|оборот|итог|total|значение/i,
  income:/приход|поступлен|зачислен|credit|income|доход|пополнен/i,
  expense:/расход|списан|дебет|debit|expense|списание/i,
  currency:/валют|currency|валюта операции/i,
  category:/категор|category|статья|категория расхода/i,
  type:/^тип|type|вид операции|операция|направление/i
 };
 function headerMap(row){
  const used=new Set(),map={};
  const keys=['date','income','expense','amount','description','currency','category','type'];
  for(const key of keys){
    for(let index=0;index<row.length;index++){
      if(used.has(index))continue;
      if(HEADERS[key].test(String(row[index]||''))){map[key]=index;used.add(index);break}
    }
  }
  return map.date!=null&&(map.amount!=null||map.income!=null||map.expense!=null)?map:null;
 }
 function csvRows(text){
  const lines=String(text||'').split(/\r?\n/).filter(line=>line.trim()!=='').slice(0,60);
  const pickDelimiter=()=>{
    let best={char:',',score:0};
    for(const char of [';','\t',',','|']){
      const counts=lines.map(line=>line.split(char).length);
      if(!counts.length)continue;
      const frequencies=new Map();
      for(const count of counts)frequencies.set(count,(frequencies.get(count)||0)+1);
      const [modalCount,modalLines]=[...frequencies.entries()].sort((a,b)=>b[1]-a[1])[0];
      const score=(modalCount-1)*(modalLines/counts.length);
      if(score>best.score)best={char,score};
    }
    return best.score>0?best.char:',';
  };
  const delimiter=pickDelimiter();
  const rows=[];let row=[],field='',quoted=false;
  for(let index=0;index<text.length;index++){
    const char=text[index];
    if(quoted){
      if(char==='"'){if(text[index+1]==='"'){field+='"';index++}else quoted=false}
      else field+=char;
    }else if(char==='"')quoted=true;
    else if(char===delimiter){row.push(field);field=''}
    else if(char==='\n'){row.push(field);rows.push(row);row=[];field=''}
    else if(char!=='\r')field+=char;
  }
  if(field||row.length){row.push(field);rows.push(row)}
  return {rows:rows.filter(item=>item.some(cell=>String(cell).trim()!=='')),delimiter};
 }
 function rowsToTransactions(rows,filename=''){
  if(!rows.length)return {transactions:[],meta:{bank:detectBank(filename),needsReview:true,reason:'Пустой файл'}};
  let headerIndex=-1,map=null;
  for(let index=0;index<Math.min(rows.length,40);index++){
    const candidate=headerMap(rows[index]);
    if(candidate){headerIndex=index;map=candidate;break}
  }
  if(!map){
    const width=Math.max(...rows.slice(0,40).map(row=>row.length));
    let dateColumn=-1,amountColumn=-1,textColumn=-1;
    for(let column=0;column<width;column++){
      const sample=rows.slice(0,120).map(row=>row[column]).filter(value=>String(value??'').trim()!=='');
      if(dateColumn<0&&sample.filter(value=>isoDate(value)).length>=Math.max(2,sample.length*0.6))dateColumn=column;
      if(amountColumn<0&&sample.filter(value=>parseAmount(value)!=null).length>=Math.max(2,sample.length*0.6))amountColumn=column;
    }
    const textLengths=[];
    for(let column=0;column<width;column++)if(column!==dateColumn&&column!==amountColumn)textLengths.push({column,length:avg(rows.slice(0,120).map(row=>String(row[column]||'').length))});
    textLengths.sort((a,b)=>b.length-a.length);
    textColumn=textLengths[0]?.column??-1;
    if(dateColumn<0||amountColumn<0)return {transactions:[],meta:{bank:detectBank(filename),needsReview:true,reason:'Не найдены колонки даты и суммы'}};
    map={date:dateColumn,amount:amountColumn,description:textColumn<0?undefined:textColumn};
    headerIndex=-1;
  }
  const tableHeader=rows.slice(0,Math.max(1,headerIndex+1)).map(row=>row.join(' ')).join(' ');
  let currency=detectCurrency(tableHeader)||detectCurrency(filename);
  const transactions=[],unparsed=[];
  for(let index=headerIndex+1;index<rows.length;index++){
    const row=rows[index];
    const date=isoDate(row[map.date])||isoDate(row[map.date]??'')||'';
    let amount=null;
    if(map.income!=null||map.expense!=null){
      const income=map.income!=null?parseAmount(row[map.income]):null;
      const expense=map.expense!=null?parseAmount(row[map.expense]):null;
      if(income!=null&&Math.abs(income)>0)amount=Math.abs(income);
      else if(expense!=null&&Math.abs(expense)>0)amount=-Math.abs(expense);
    }else if(map.amount!=null){
      amount=parseAmount(row[map.amount]);
      if(amount!=null){
        const type=map.type!=null?String(row[map.type]||''):'';
        if(/расход|списан|дебет|debit|платёж|платеж|исходящ|снятие/i.test(type))amount=-Math.abs(amount);
        else if(/приход|поступлен|зачислен|credit|income|входящ|пополнен/i.test(type))amount=Math.abs(amount);
      }
    }
    if(amount==null||Math.abs(amount)<0.005){if(row.some(cell=>String(cell??'').trim()!==''))unparsed.push(index);continue}
    const description=String((map.description!=null?row[map.description]:'')||'').replace(/\s+/g,' ').trim()||(amount>0?'Поступление':'Списание');
    const rowCurrency=map.currency!=null?detectCurrency(row[map.currency]):'';
    const rowCategory=map.category!=null?String(row[map.category]||'').trim():'';
    transactions.push({
      date,
      amount:round(amount),
      currency:rowCurrency||currency||'',
      description:description.slice(0,240),
      category:rowCategory||classify(description),
      type:amount>0?'income':'expense'
    });
    if(!currency&&rowCurrency)currency=rowCurrency;
  }
  const currencyCounts=new Map();
  for(const item of transactions)if(item.currency)currencyCounts.set(item.currency,(currencyCounts.get(item.currency)||0)+1);
  const topCurrency=[...currencyCounts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||currency||'';
  for(const item of transactions)if(!item.currency)item.currency=topCurrency;
  const needsReview=transactions.length===0||unparsed.length>Math.max(3,transactions.length*0.3)||transactions.some(item=>!item.date);
  return {
    transactions,
    currency:topCurrency,
    meta:{bank:detectBank(filename+' '+tableHeader),needsReview,skippedRows:unparsed.length,sourceRows:rows.length}
  };
 }
 async function unzip(buffer){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);
  let eocd=-1;
  for(let index=bytes.length-22;index>=Math.max(0,bytes.length-65558);index--){
    if(view.getUint32(index,true)===0x06054b50){eocd=index;break}
  }
  if(eocd<0)throw Error('Файл XLSX повреждён или это не ZIP-контейнер');
  const count=view.getUint16(eocd+10,true),offset=view.getUint32(eocd+16,true),files=new Map();
  let cursor=offset;
  for(let index=0;index<count;index++){
    if(view.getUint32(cursor,true)!==0x02014b50)break;
    const method=view.getUint16(cursor+10,true),size=view.getUint32(cursor+20,true),nameLength=view.getUint16(cursor+28,true),extraLength=view.getUint16(cursor+30,true),commentLength=view.getUint16(cursor+32,true),localOffset=view.getUint32(cursor+42,true);
    const name=new TextDecoder().decode(bytes.subarray(cursor+46,cursor+46+nameLength));
    const localNameLength=view.getUint16(localOffset+26,true),localExtraLength=view.getUint16(localOffset+28,true);
    const start=localOffset+30+localNameLength+localExtraLength;
    files.set(name,{method,data:bytes.subarray(start,start+size)});
    cursor+=46+nameLength+extraLength+commentLength;
  }
  if(typeof DecompressionStream==='undefined')throw Error('Браузер не поддерживает распаковку XLSX. Экспортируйте CSV.');
  async function read(name){
    const file=files.get(name);
    if(!file)return '';
    if(file.method===0)return new TextDecoder().decode(file.data);
    const stream=new Blob([file.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }
  return {read};
 }
 function textOf(node){return [...node.getElementsByTagName('t')].map(item=>item.textContent||'').join('')}
 function columnIndex(reference){
  const match=String(reference||'').match(/^([A-Z]+)/i);
  if(!match)return 0;
  let index=0;
  for(const char of match[1].toUpperCase())index=index*26+char.charCodeAt(0)-64;
  return index-1;
 }
 function sheetRows(xml,shared){
  const document=new DOMParser().parseFromString(xml,'application/xml');
  const rows=[];
  for(const row of document.getElementsByTagName('row')){
    const values=[];
    for(const cell of row.getElementsByTagName('c')){
      const index=columnIndex(cell.getAttribute('r')||'A1'),type=cell.getAttribute('t');
      let value='';
      if(type==='inlineStr')value=textOf(cell);
      else{
        const node=cell.getElementsByTagName('v')[0];
        value=node?node.textContent:'';
        if(type==='s')value=shared[Number(value)]??'';
      }
      values[index]=value;
    }
    rows.push(values.map(item=>item??''));
  }
  return rows;
 }
 async function parseXlsx(buffer,filename=''){
  const {read}=await unzip(buffer);
  const sharedXml=await read('xl/sharedStrings.xml');
  let shared=[];
  if(sharedXml){const document=new DOMParser().parseFromString(sharedXml,'application/xml');shared=[...document.getElementsByTagName('si')].map(textOf)}
  let sheet=await read('xl/worksheets/sheet1.xml');
  if(!sheet){
    const workbook=await read('xl/workbook.xml');
    const relationMatch=String(workbook).match(/synergy.github.io/synergychain/r:id="([^"]+)"/);
    if(relationMatch){
      const rels=await read('xl/_rels/workbook.xml.rels');
      const rel=String(rels).match(new RegExp('Id="'+relationMatch[1]+'"[^>]*Target="([^"]+)"'));
      if(rel)sheet=await read('xl/'+String(rel[1]).replace(/^\/?xl\//,'').replace(/^\//,''));
    }
  }
  if(!sheet)throw Error('В файле XLSX не найден рабочий лист');
  return rowsToTransactions(sheetRows(sheet,shared),filename);
 }
 function parseOfx(text,filename=''){
  const source=String(text||'');
  const currency=source.match(/<CURDEF>\s*([A-Z]{3})/i)?.[1]?.toUpperCase()||'';
  const blocks=[...source.matchAll(/<STMTTRN>([\s\S]*?)(?=<STMTTRN>|<\/BANKTRANLIST>|$)/gi)].map(match=>match[1]);
  const rows=[['Дата','Сумма','Описание','Валюта']];
  for(const block of blocks){
   const field=name=>block.match(new RegExp('<'+name+'>\\s*([^<\\r\\n]*)','i'))?.[1]?.trim()||'';
   const rawDate=field('DTPOSTED'),dateMatch=rawDate.match(/^(\d{4})(\d{2})(\d{2})/);
   const date=dateMatch?dateMatch[1]+'-'+dateMatch[2]+'-'+dateMatch[3]:'';
   const amount=parseAmount(field('TRNAMT'));
   if(amount==null)continue;
   const transactionType=field('TRNTYPE').toUpperCase();
   const signed=amount;
   const description=field('NAME')||field('MEMO')||field('PAYEE')||transactionType||'Банковская операция';
   rows.push([date,signed,description.slice(0,240),currency]);
  }
  return rowsToTransactions(rows,filename);
 }
 function parseMt940(text,filename=''){
  const lines=String(text||'').replace(/\r/g,'').split('\n');
  let currency='';
  for(const line of lines){const match=line.match(/^:(?:60[FM]|62[FM]):[CD]\d{6}([A-Z]{3})/);if(match){currency=match[1];break}}
  const rows=[['Дата','Сумма','Описание','Валюта']];
  let current=null;
  const flush=()=>{if(current)rows.push([current.date,current.amount,current.description||'Банковская операция',currency])};
  for(const line of lines){
   if(line.startsWith(':61:')){
    flush();
    const match=line.slice(4).match(/^(\d{6})(?:\d{4})?((?:[CD]R?)|(?:R[CD]))([\d,]+)(?:[A-Z])?/);
    if(!match){current=null;continue}
    const year=Number(match[1].slice(0,2)),fullYear=year>=70?1900+year:2000+year;
    const amount=parseAmount(match[3]);
    if(amount==null){current=null;continue}
    const direction=match[2]==='RC'?'D':match[2]==='RD'?'C':match[2][0];
    current={date:fullYear+'-'+match[1].slice(2,4)+'-'+match[1].slice(4,6),amount:direction==='D'?-Math.abs(amount):Math.abs(amount),description:''};
   }else if(current&&line.startsWith(':86:'))current.description=line.slice(4).replace(/\?\d{2}/g,' ').replace(/\s+/g,' ').trim();
   else if(current&&line&&!line.startsWith(':'))current.description=(current.description+' '+line.trim()).trim().slice(0,240);
  }
  flush();
  return rowsToTransactions(rows,filename);
 }
 function rejectUnsupportedTextFormat(filename=''){
  if(/\.pdf$/i.test(filename))throw Error('PDF-выписки не поддерживаются. Экспортируйте выписку из банка в CSV, XLSX, OFX или MT940.');
  if(/\.xls$/i.test(filename)&&! /\.xlsx$/i.test(filename))throw Error('Формат XLS не поддерживается. Сохраните выписку как XLSX или CSV.');
 }
 function parse(body){
  const {text,filename}=body||{};
  rejectUnsupportedTextFormat(String(filename||''));
  const source=String(text||'');
  if(/\.ofx$/i.test(filename||'')||/<OFX[>\s]/i.test(source)||/<STMTTRN>/i.test(source))return parseOfx(source,filename||'');
  if(/\.(?:mt940|sta)$/i.test(filename||'')||/^:20:/m.test(source)||/^:61:/m.test(source))return parseMt940(source,filename||'');
  const {rows}=csvRows(source);
  return rowsToTransactions(rows,filename||'');
 }
 async function parseFile(body){
  const {filename='',content_base64=''}=body||{};
  if(!content_base64)throw Error('Пустой файл');
  rejectUnsupportedTextFormat(String(filename));
  const binary=atob(content_base64),bytes=new Uint8Array(binary.length);
  for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  if(/\.xlsx$/i.test(filename))return await parseXlsx(bytes.buffer,filename);
  if(/\.(?:csv|tsv|txt|ofx|sta|mt940)$/i.test(filename)){
   const text=new TextDecoder('utf-8').decode(bytes);
   return parse({filename,text});
  }
  throw Error('Формат файла не поддерживается. Используйте CSV, TSV, TXT, OFX, MT940 или XLSX.');
 }
 function buildStats(transactions,currency=''){
  const items=(Array.isArray(transactions)?transactions:[]).filter(item=>item&&Number.isFinite(Number(item.amount)));
  const code=currency||items.find(item=>item.currency)?.currency||'';
  const income=sum(items.filter(item=>num(item.amount)>0).map(item=>num(item.amount)));
  const expense=sum(items.filter(item=>num(item.amount)<0).map(item=>Math.abs(num(item.amount))));
  const net=income-expense;
  const byMonthMap=new Map();
  for(const item of items){
    const month=String(item.date||'').slice(0,7)||'Без даты';
    if(!byMonthMap.has(month))byMonthMap.set(month,{month,income:0,expense:0,count:0});
    const bucket=byMonthMap.get(month);bucket.count+=1;
    if(num(item.amount)>0)bucket.income+=num(item.amount);else bucket.expense+=Math.abs(num(item.amount));
  }
  const byMonth=[...byMonthMap.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(row=>({...row,income:round(row.income),expense:round(row.expense)}));
  const byCategoryMap=new Map();
  for(const item of items){
    if(num(item.amount)>=0)continue;
    const category=item.category||classify(item.description);
    if(!byCategoryMap.has(category))byCategoryMap.set(category,0);
    byCategoryMap.set(category,byCategoryMap.get(category)+Math.abs(num(item.amount)));
  }
  const byCategory=[...byCategoryMap.entries()].sort((a,b)=>b[1]-a[1]).map(([category,total])=>({category,total:round(total),percent:expense?round(total/expense*100,1):0}));
  const topExpenses=items.filter(item=>num(item.amount)<0).sort((a,b)=>num(a.amount)-num(b.amount)).slice(0,10).map(item=>({date:item.date,description:item.description,category:item.category,amount:round(Math.abs(num(item.amount))),currency:item.currency||code}));
  const recurringMap=new Map();
  for(const item of items){
    if(num(item.amount)>=0)continue;
    const key=String(item.description||'').toLowerCase().replace(/[^a-zа-яё0-9 ]+/gi,' ').replace(/\s+/g,' ').trim().slice(0,48);
    if(!key)continue;
    if(!recurringMap.has(key))recurringMap.set(key,{description:item.description,months:new Set(),total:0,count:0});
    const entry=recurringMap.get(key);
    if(item.date)entry.months.add(String(item.date).slice(0,7));
    entry.total+=Math.abs(num(item.amount));entry.count+=1;
  }
  const recurring=[...recurringMap.values()].filter(entry=>entry.count>=3&&entry.months.size>=2).sort((a,b)=>b.total-a.total).slice(0,12).map(entry=>{
    const monthlyAmount=entry.total/Math.max(1,entry.months.size);
    return {description:entry.description,months:entry.months.size,occurrences:entry.count,monthlyAmount:round(monthlyAmount),annualCost:round(monthlyAmount*12)};
  });
  return {
    currency:code,
    totalIncome:round(income),
    totalExpense:round(expense),
    net:round(net),
    savingsRate:income>0?round(net/income,4):0,
    transactionCount:items.length,
    byMonth,
    byCategory,
    topExpenses,
    recurring,
    period:{from:byMonth.find(row=>row.month!=='Без даты')?.month||'',to:[...byMonth].reverse().find(row=>row.month!=='Без даты')?.month||''}
  };
 }
 function analyze(body){
  const transactions=body?.transactions||[];
  const stats=buildStats(transactions,body?.currency||body?.baseCurrency||'');
  const code=stats.currency;
  const actions=[],risks=[];
  if(stats.net<0)actions.push(`Чистый поток отрицательный (${fmt(stats.net,code)}). Сократите необязательные расходы или увеличьте поступления.`);
  else if(stats.savingsRate<0.1&&stats.totalIncome>0)actions.push(`Норма сбережений ${round(stats.savingsRate*100,1)}%. Зафиксируйте резерв не менее 10% доходов.`);
  if(stats.byCategory[0])actions.push(`Крупнейшая категория расходов — «${stats.byCategory[0].category}» (${fmt(stats.byCategory[0].total,code)}, ${stats.byCategory[0].percent}%). Проверьте, есть ли там сокращаемые траты.`);
  if(stats.recurring.length)actions.push(`Регулярные платежи: ${stats.recurring.length} позиций на ${fmt(sum(stats.recurring.map(row=>row.monthlyAmount)),code)} в месяц. Пересмотрите подписки и договоры.`);
  if(!actions.length)actions.push('Существенных отклонений не найдено. Продолжайте вести учёт и сверяйте категории с банком.');
  if(stats.byCategory[0]&&stats.byCategory[0].percent>50)risks.push(`Концентрация расходов: одна категория занимает ${stats.byCategory[0].percent}% всех трат.`);
  if(stats.byMonth.length>=2){
    const expenses=stats.byMonth.map(row=>row.expense);
    if(avg(expenses)>0&&std(expenses)/avg(expenses)>0.35)risks.push('Расходы заметно меняются от месяца к месяцу — прогноз будет менее точным.');
  }
  if(stats.transactionCount<20)risks.push('Мало операций для устойчивых выводов: результат носит предварительный характер.');
  if(!risks.length)risks.push('Явных структурных рисков в выписке не обнаружено; ликвидность и обязательства требуют отдельной проверки.');
  const summary=`За период ${stats.period.from||'—'} — ${stats.period.to||'—'}: доходы ${fmt(stats.totalIncome,code)}, расходы ${fmt(stats.totalExpense,code)}, чистый поток ${fmt(stats.net,code)}. Операций: ${stats.transactionCount}.`;
  return {
    stats,
    insights:{
      summary,
      priority_actions:actions.slice(0,3),
      risks:risks.slice(0,3),
      disclaimer:'Расчёт выполнен детерминированно по загруженной выписке. Категории и суммы требуют сверки с оригиналом; это управленческая аналитика, а не аудиторское заключение.'
    }
  };
 }
 function forecast(body){
  const transactions=body?.transactions||[],months=clamp(body?.months||6,1,24);
  const stats=buildStats(transactions,body?.currency||'');
  const history=stats.byMonth.filter(row=>row.month!=='Без даты');
  const rawNets=history.map(row=>round(row.income-row.expense));
  let nets=rawNets;
  if(rawNets.length>=3){
    const center=median(rawNets),spread=median(rawNets.map(value=>Math.abs(value-center)))*1.4826;
    if(spread>0)nets=rawNets.map(value=>clamp(value,center-spread*2.5,center+spread*2.5));
  }
  const observedMonths=history.length;
  const fixedMonthlyExpense=round(sum(stats.recurring.map(row=>row.monthlyAmount)));
  const avgExpense=avg(history.map(row=>row.expense));
  const avgVariableExpense=round(Math.max(0,avgExpense-fixedMonthlyExpense));
  let base=sum(nets);
  let intercept=avg(nets),slope=0;
  if(observedMonths>=2){
    const meanX=(observedMonths-1)/2,meanY=avg(nets);
    const numerator=sum(nets.map((value,index)=>(index-meanX)*(value-meanY)));
    const denominator=sum(nets.map((value,index)=>(index-meanX)**2));
    slope=denominator?numerator/denominator:0;
    intercept=meanY-slope*meanX;
  }
  const residualStd=observedMonths>=3?std(nets.map((value,index)=>value-(intercept+slope*index))):Math.abs(avg(nets))*0.35;
  const result=[];
  for(let step=1;step<=months;step++){
    const projected=intercept+slope*(observedMonths-1+step);
    base+=projected;
    const uncertainty=residualStd*Math.sqrt(step)*1.96;
    result.push({month:step,cumulativeBalance:round(base),confidenceLow:round(base-uncertainty),confidenceHigh:round(base+uncertainty),projectedNet:round(projected)});
  }
  return {
    forecast:{
      currency:stats.currency,
      months:result,
      basis:{observedMonths,fixedMonthlyExpense,avgVariableExpense,avgMonthlyNet:round(avg(nets)),trend:round(slope)},
      warning:observedMonths<3?'Меньше трёх месяцев истории: прогноз ориентировочный, доверительный интервал широкий.':'Прогноз построен по линейному тренду и регулярным платежам; разовые операции могут искажать результат.'
    }
  };
 }
 function anomalies(body){
  const transactions=(body?.transactions||[]).filter(item=>item&&Number.isFinite(Number(item.amount)));
  const amounts=transactions.map(item=>Math.abs(num(item.amount)));
  const mean=avg(amounts),deviation=std(amounts);
  const outliers=deviation>0?transactions.map(item=>{
    const value=Math.abs(num(item.amount)),z=(value-mean)/deviation;
    return {item,z};
  }).filter(entry=>entry.z>=2.5).sort((a,b)=>b.z-a.z).slice(0,20).map(entry=>({
    date:entry.item.date,description:entry.item.description,amount:round(num(entry.item.amount)),currency:entry.item.currency||'',zScore:round(entry.z)
  })):[];
  const duplicates=[];
  const sorted=[...transactions].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const normalize=value=>String(value||'').toLowerCase().replace(/[^a-zа-яё0-9]+/gi,' ').trim();
  for(let first=0;first<sorted.length;first++){
    for(let second=first+1;second<sorted.length&&second<first+40;second++){
      const a=sorted[first],b=sorted[second];
      if(!a.date||!b.date)continue;
      const days=Math.abs((new Date(b.date)-new Date(a.date))/86400000);
      if(days>3)break;
      if(Math.abs(Math.abs(num(a.amount))-Math.abs(num(b.amount)))>0.01)continue;
      const nameA=normalize(a.description),nameB=normalize(b.description);
      if(!nameA||!nameB)continue;
      if(nameA===nameB||nameA.includes(nameB)||nameB.includes(nameA)){
        duplicates.push({pair:[{date:a.date,description:a.description,amount:round(num(a.amount)),currency:a.currency||''},{date:b.date,description:b.description,amount:round(num(b.amount)),currency:b.currency||''}],daysDiff:round(days)});
      }
    }
    if(duplicates.length>=20)break;
  }
  return {outliers,duplicates};
 }
 function score(body){
  const stats=buildStats(body?.transactions||[],body?.currency||'');
  const income=stats.totalIncome,expense=stats.totalExpense;
  const savings=income>0?stats.net/income:0;
  const topShare=stats.byCategory[0]?.percent||0;
  const monthlyExpenses=stats.byMonth.filter(row=>row.month!=='Без даты').map(row=>row.expense);
  const volatility=avg(monthlyExpenses)>0?std(monthlyExpenses)/avg(monthlyExpenses):0;
  const recurringMonthly=sum(stats.recurring.map(row=>row.monthlyAmount));
  const recurringShare=avg(monthlyExpenses)>0?recurringMonthly/avg(monthlyExpenses)*100:0;
  let points=50;
  points+=clamp(savings*80,-25,25);
  points+=topShare>60?-15:topShare>45?-8:5;
  points+=recurringShare>60?-12:recurringShare>40?-6:4;
  points+=volatility>0.6?-10:volatility>0.35?-4:4;
  points+=income>0&&expense>0?5:-5;
  const total=Math.round(clamp(points,0,100));
  const letter=total>=85?'A':total>=70?'B':total>=55?'C':total>=40?'D':'E';
  const label=total>=85?'устойчивое':total>=70?'стабильное':total>=55?'умеренное':total>=40?'напряжённое':'рискованное';
  const gradeMap={A:'A',B:'B',C:'C',D:'D',E:'E'};
  return {
    score:{
      overallGrade:gradeMap[letter],
      overallScore:total,
      savingsRate:round(savings*100,1),
      topCategoryShare:round(topShare,1),
      recurringLoadShare:round(recurringShare,1),
      expenseVolatility:round(volatility*100,1),
      expenseDiversification:topShare>60?`Высокая концентрация: «${stats.byCategory[0]?.category||'—'}» занимает ${round(topShare,1)}% расходов.`:`Расходы распределены по ${stats.byCategory.length} категориям; крупнейшая — ${round(topShare,1)}%.`,
      summary:`Состояние ${label}: ${total}/100. Норма сбережений ${round(savings*100,1)}%, регулярная нагрузка ${round(recurringShare,1)}%.`,
      percentileNote:'Скоринг внутренний: рассчитан по вашей выписке без сравнения с внешними базами и не является кредитным рейтингом.'
    }
  };
 }
 const TAX_RATES={RU:6,KZ:3,AE:9,US:25,DE:30,FR:33,GB:20,GE:1,TR:20,AM:20,BY:6,UZ:12,KG:10};
 function taxEstimate(body){
  const monthlyIncome=Math.max(0,num(body?.monthlyIncomeAvg));
  const country=String(body?.country||'RU').toUpperCase().slice(0,2);
  const defaultRate=TAX_RATES[country]??6;
  const rate=clamp(num(body?.rate)||defaultRate,0,100);
  const monthly=monthlyIncome*rate/100,yearly=monthly*12;
  return {
    tax:{
      'Страна':country,
      'Ставка':`${round(rate,1)}%`,
      'Доход в месяц':fmt(monthlyIncome),
      'Налог в месяц':fmt(monthly),
      'Налог за год':fmt(yearly),
      'Доход после налога в месяц':fmt(monthlyIncome-monthly),
      'Эффективная нагрузка':monthlyIncome>0?`${round(monthly/monthlyIncome*100,1)}%`:'0%',
      disclaimer:'Оценка упрощённая и не учитывает вычеты, взносы, НДС и региональные ставки. Сверьтесь с налоговым консультантом.'
    }
  };
 }
 function debtLetter(body){
  const creditor=String(body?.creditor||'Кредитор').trim();
  const amount=parseAmount(body?.amount);
  const situation=String(body?.situation||'').trim();
  const today=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(new Date());
  const lines=[
    `Исх. № ______ от ${today}`,
    `Кому: ${creditor}`,
    '',
    'Обращение по задолженности',
    '',
    `Прошу рассмотреть возможность урегулирования задолженности${amount!=null?` в размере ${fmt(Math.abs(amount))}`:''} на условиях рассрочки или реструктуризации.`,
    situation?`Обстоятельства: ${situation}`:'',
    'Готов(а) предоставить подтверждающие документы и согласовать график платежей. Прошу направить письменный ответ с предложенными условиями в течение 10 рабочих дней.',
    '',
    'С уважением,',
    '________________________ / ________________________',
    'Дата: ' + today
  ].filter(line=>line!=='');
  return {letter:lines.join('\n')};
 }
 window.SYNERGY_CFO_FINANCE={parse,parseXlsx,parseFile,stats:body=>({stats:buildStats(body?.transactions||[],body?.currency||'')}),analyze,forecast,anomalies,score,taxEstimate,debtLetter,buildStats};
})();
