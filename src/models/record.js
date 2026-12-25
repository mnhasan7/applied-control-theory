import Papa from 'papaparse'

export function parseRecord(text){
  if(text.length>10*1024*1024)throw Error('Keep the CSV under 10 MB. Export a shorter interval around the step.')
  const data=Papa.parse(text.replace(/^\uFEFF/,'').trim(),{skipEmptyLines:'greedy',delimitersToGuess:[',',';','\t']})
  if(data.errors.length)throw Error('Check the delimiter and quotes. Use a comma, semicolon or tab between fields.')
  const [head,...rows]=data.data
  if(!head||head.length<3||rows.length<12)throw Error('Include a header and at least 12 rows with time, actuator input and measured output.')
  if(head.length>200||rows.length>100000)throw Error('Use at most 200 columns and 100,000 rows.')
  if(head.every(h=>Number.isFinite(Number(h))))throw Error('Please add a header row with names for the three signals.')
  const headers=head.map((h,i)=>h.trim()||'Column '+(i+1))
  const labels=headers.map(h=>h.toLowerCase().replace(/[_-]/g,' '))
  const match=re=>labels.findIndex(h=>re.test(h))
  const guesses=[match(/\b(t|time|timestamp|datetime|date|elapsed|seconds)\b/),match(/\b(u|mv|co|op|input|command|actuator|valve|heater|power|manipulated)\b/),match(/\b(y|pv|measurement|measured|response|process value|temperature|flow|speed|level)\b/)]
  // TCLab files commonly contain two heater and two sensor channels.
  const q1=match(/\bq1\b/),t1=match(/\bt1\b/)
  if(guesses[1]===-1&&guesses[2]===-1&&q1>=0&&t1>=0){
    guesses[1]=q1
    guesses[2]=t1
  }
  const generic=match(/\boutput\b/)
  if(guesses[2]===-1&&generic!==guesses[1])guesses[2]=generic
  const cols=guesses.map((g,i)=>g>=0&&guesses.indexOf(g)===i?g:-1)
  for(let j=0;j<3;j++)if(cols[j]<0)cols[j]=headers.findIndex((_,k)=>!cols.includes(k))
  const time=labels[cols[0]]
  const unit=/\b(ms|milliseconds?)\b/.test(time)?'ms':/\b(min|minutes?)\b/.test(time)?'min':
    /^\d{4}-\d\d-\d\d[T ]/.test(rows[0][cols[0]]?.trim())?'iso':'s'
  return {headers,rows,decimalComma:data.meta.delimiter!==',',cols,unit}
}

function number(cell,comma){
  const token=comma?cell.replace(',','.'):cell
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token)?Number(token):NaN
}
export function selectRecord(record,{cols,unit,first=1,last=record.rows.length}){
  if(new Set(cols).size!==3)throw Error('Choose three different columns.')
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>record.rows.length||last-first<11)
    throw Error('Select at least 12 data rows within the record. The header is excluded.')
  if(last-first+1>20000)throw Error('Choose up to 20,000 rows around one input step.')
  const rows=[]
  let start
  for(let n=first;n<=last;n++){
    const raw=record.rows[n-1]
    if(raw.length!==record.headers.length)throw Error('Data row '+n+' has a different number of fields than the header.')
    const [time,u,y]=cols.map(i=>raw[i].trim())
    const t=unit==='iso'?isoTime(time):number(time,record.decimalComma)*({s:1,min:60,ms:.001}[unit])
    const input=number(u,record.decimalComma),output=number(y,record.decimalComma)
    if(![t,input,output].every(Number.isFinite))throw Error('Invalid time or missing numeric value on data row '+n+'. Check the columns and time format.')
    if(Math.abs(input)>1e12||Math.abs(output)>1e12)throw Error('Rescale the input and output to ordinary engineering units.')
    start??=t
    if(rows.length && t-start<=rows.at(-1)[0])throw Error('Time must increase strictly. Check data row '+n+' for duplicate or reversed time.')
    rows.push([t-start,input,output])
  }
  if(rows.at(-1)[0]>1e10 || rows.at(-1)[0]<1e-6)throw Error('Check the elapsed time scale before fitting.')
  return rows
}

function isoTime(time){
  if(!/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/i.test(time))return NaN
  return Date.parse(time.replace(' ','T')+(/(Z|[+-]\d\d:\d\d)$/i.test(time)?'':'Z'))/1000
}

// A reproducible teaching record, never presented as plant measurements.
export function sampleCSV(){
  const data=['time_s,heater_pct,outlet_degC']
  for(let j=0;j<=240;j++){
    const step=j>=30,dt=Math.max(j-38,0)
    const y=64+7.2*(1-Math.exp(-dt/34))+.053*Math.sin(j*1.83)+.035*Math.cos(j*.57)
    data.push([j,step?46:34,y.toFixed(4)].join(','))
  }
  return data.join('\r\n')
}
