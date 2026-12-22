// Local preview only. All data is held in memory.
const demo = {current:null, history:[],swaps:2};
async function previewRequest(path,options){
 if(path==='/api/wishes')return Response.json({ok:true});
 const {action,slot}=JSON.parse(options.body);
 if(action==='open'&&!demo.current){
  const pool=GIFTS.filter(g=>!demo.history.some(t=>t.gift===g.id));
  const gift=pool[Math.floor(Math.random()*pool.length)].id;
  demo.current={slot,gift,status:'open',id:crypto.randomUUID()};
 }else if(action==='open'&&demo.current&&demo.swaps>0&&slot!==demo.current.slot&&!demo.history.some(t=>t.slot===slot)){
  // замена подарка: прежний подарок уходит в историю, открывается новый
  demo.history.push({...demo.current,used:true});demo.swaps--;
  const pool=GIFTS.filter(g=>!demo.history.some(t=>t.gift===g.id));
  const gift=pool[Math.floor(Math.random()*pool.length)].id;
  demo.current={slot,gift,status:'open',id:crypto.randomUUID()};
 }
 return Response.json(demo);
}
