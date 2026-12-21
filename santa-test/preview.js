// Local preview only. All data is held in memory.
const demo = {current:null, history:[],swaps:2};
async function previewRequest(path,options){
 if(path==='/api/wishes')return Response.json({ok:true});
 const {action,slot}=JSON.parse(options.body);
 if(action==='open'&&!demo.current){
  const pool=GIFTS.filter(g=>!demo.history.some(t=>t.gift===g.id));
  const gift=pool[Math.floor(Math.random()*pool.length)].id;
  demo.current={slot,gift,status:'open',id:crypto.randomUUID()};
 }
 return Response.json(demo);
}
