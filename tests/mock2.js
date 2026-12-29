window.supabase={createClient:function(){
  var db={settings:[],accounts:[],categories:[],transactions:[],investments:[],assets:[],liabilities:[],net_worth_snapshots:[],nw_days:[],funds:[],fund_moves:[],budgets:[],salary_split:[],captured_payments:[],capture_codes:[],loans:[],loan_payments:[],loan_extras:[],loan_receipts:[],investment_purchases:[],recurring:[],push_prefs:[],push_subscriptions:[]};var session=null;var uid='user-1';if(window.__preMeta)session={user:{id:uid,email:'a@b.c',user_metadata:window.__preMeta}};
  var uuid=function(){return crypto.randomUUID()};
  window.__db=db;
  function Q(t){this.t=t;this.op='select';this.f=[];this.rg=null}
  Q.prototype.select=function(c){this.ret=true;this.cols=c;return this};
  Q.prototype.insert=function(r){this.op='insert';this.p=r;return this};
  Q.prototype.update=function(p){this.op='update';this.p=p;return this};
  Q.prototype.upsert=function(p,o){this.op='upsert';this.p=p;this.oc=o&&o.onConflict;return this};
  Q.prototype.delete=function(){this.op='delete';return this};
  Q.prototype.eq=function(c,v){this.f.push([c,v]);return this};
  Q.prototype.order=function(){return this};
  Q.prototype.limit=function(){return this};
  Q.prototype.range=function(a,b){this.rg=[a,b];return this};
  Q.prototype.then=function(res,rej){try{res(this.run())}catch(e){rej&&rej(e)}};
  Q.prototype.gte=function(c,v){this.f.push([c,v,'gte']);return this};
  Q.prototype.neq=function(c,v){this.f.push([c,v,'neq']);return this};
  Q.prototype.in=function(c,v){this.f.push([c,v,'in']);return this};
  Q.prototype.match=function(r){return this.f.every(function(x){return x[2]==='gte'?String(r[x[0]])>=String(x[1]):x[2]==='neq'?r[x[0]]!==x[1]:x[2]==='in'?x[1].indexOf(r[x[0]])>=0:r[x[0]]===x[1]})};
  Q.prototype.run=function(){if(window.__failOnce&&this.op!=='select'){window.__failOnce--;return {data:null,error:{message:'permission denied for table '+this.t,code:'42501'}}}
    var t=this.t,rows=db[t],self=this;
    if(window.__netdown)return {data:null,error:{message:'Failed to fetch'}};
    if(!window.__capOn&&(t==='captured_payments'||t==='capture_codes'))return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(t==='captured_payments'&&this.op==='upsert'){var added=[];(Array.isArray(this.p)?this.p:[this.p]).forEach(function(r){if(rows.some(function(x){return x.user_id===r.user_id&&x.ref===r.ref}))return;var o=Object.assign({id:uuid(),status:'new',created_at:new Date().toISOString()},r);rows.push(o);added.push(Object.assign({},o))});return {data:added,error:null}}
    if(window.__v99On&&!db.bank_matches){db.bank_matches=[];db.entry_history=[];rows=db[t]}if(window.__cardsOn&&!db.card_designs)db.card_designs=[];if(!db[t])return {data:null,error:{message:'relation "'+t+'" does not exist',code:'42P01'}};rows=db[t];
    if(t==='bank_matches'&&this.op==='upsert'){var bm=rows.find(function(x){return x.account_id===self.p.account_id&&x.month===self.p.month});if(bm)Object.assign(bm,self.p);else{bm=Object.assign({id:uuid(),user_id:uid},self.p);rows.push(bm)}return {data:[Object.assign({},bm)],error:null}}
    if(t==='entry_history'&&this.op==='select'){var hl=rows.filter(function(r){return self.match(r)}).slice().reverse().map(function(r){return Object.assign({},r)});return {data:hl,error:null}}
    if(window.__v99On&&t==='transactions'&&(this.op==='update'||this.op==='delete')){rows.filter(function(r){return self.match(r)}).forEach(function(r){var o=Object.assign({},r),n=self.op==='update'?Object.assign({},r,self.p):null;if(n&&JSON.stringify(n)===JSON.stringify(o))return;var act=self.op==='delete'?'delete':(!o.deleted_at&&n.deleted_at?'deleted':(o.deleted_at&&!n.deleted_at?'restored':'edit'));db.entry_history.push({id:db.entry_history.length+1,user_id:uid,tbl:'transactions',row_id:r.id,action:act,old_row:o,new_row:n,changed_at:new Date().toISOString()})})}
    if(t==='capture_codes'&&this.op==='upsert'){var e0=rows.find(function(x){return x.user_id===self.p.user_id});if(e0)Object.assign(e0,self.p);else rows.push(Object.assign({},self.p));return {data:[Object.assign({},self.p)],error:null}}
    if(window.__noPush&&(t==='push_prefs'||t==='push_subscriptions'))return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(window.__noLogo&&t==='investments'&&this.op==='select'&&this.cols==='logo')return {data:null,error:{message:'column investments.logo does not exist',code:'42703'}};
    if(window.__noDays&&t==='nw_days'&&this.op==='select')return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(window.__noPurch&&t==='investment_purchases'&&this.op==='select')return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(window.__noExtras&&(t==='loan_extras'||t==='loan_receipts')&&this.op==='select')return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(window.__noLoans&&(t==='loans'||t==='loan_payments')&&this.op==='select')return {data:null,error:{message:'relation does not exist',code:'42P01'}};
    if(window.__failSelect&&this.op==='select')return {data:null,error:{message:'permission denied for table accounts',code:'42501'}};
    if(window.__fail&&this.op!=='select')return {data:null,error:{message:'Failed to fetch'}};
    if(this.op==='insert'){
      var arr=(Array.isArray(this.p)?this.p:[this.p]).map(function(r){
        var o=Object.assign({id:uuid(),user_id:uid,created_at:new Date(Date.now()+rows.length).toISOString()},r);
        if(t==='transactions'){o.rate=o.rate==null?1:o.rate;o.deleted_at=o.deleted_at||null;o.is_refund=!!o.is_refund;o.is_adjustment=!!o.is_adjustment;o.amount_base=Math.round(o.amount*o.rate*100)/100;
          if(!(o.amount>0))return {__err:1};
          if((o.kind==='transfer')!==(o.to_account_id!=null))return {__err:1}}
        if(t==='categories'){o.essential=!!o.essential;o.archived=!!o.archived;o.parent_id=o.parent_id||null}
        if(t==='investments'){o.status=o.status||'open';o.fees=o.fees||0;o.sale_fees=o.sale_fees||0;o.price_updated_at=o.price_updated_at||new Date().toISOString();o.current_price=o.current_price==null?0:o.current_price;if(!(o.quantity>0))return {__err:1}}
        if(t==='assets'||t==='liabilities'){o.updated_at=o.updated_at||new Date().toISOString();if(t==='liabilities')o.min_payment=o.min_payment||0}
        if(t==='funds'){o.archived=false;o.sort=0;o.kind=o.kind||'savings'}
        if(t==='fund_moves'){if(!(o.amount>0))return {__err:1};o.transfer_group=o.transfer_group||null}
        if(t==='salary_split'){o.active=true;o.sort=0;if(!(o.value>0))return {__err:1}}
        if(t==='budgets'){if(db.budgets.some(function(x){return x.category_id===o.category_id}))return {__err:1}}
        if(t==='loans'){o.due_date=o.due_date||null;o.note=o.note||null}
        if(t==='loan_payments'){o.transaction_id=o.transaction_id||null}
        if(t==='accounts'){o.archived=false;o.opening_balance=o.opening_balance||0}
        return o});
      if(arr.some(function(a){return a.__err}))return {data:null,error:{message:'constraint'}};
      arr.forEach(function(a){rows.push(a)});return {data:arr.map(function(a){return Object.assign({},a)}),error:null}}
    if(this.op==='update'&&t==='captured_payments'&&this.p.ref&&rows.some(function(r){return r.ref===self.p.ref&&!self.match(r)}))return {data:null,error:{message:'duplicate key value violates unique constraint',code:'23505'}};
    if(this.op==='update'){var out=[];rows.forEach(function(r){if(self.match(r)){Object.assign(r,self.p);if(t==='transactions')r.amount_base=Math.round(r.amount*r.rate*100)/100;out.push(Object.assign({},r))}});return {data:out,error:null}}
    if(this.op==='upsert'){var ex=rows.find(function(r){return t==='net_worth_snapshots'?(r.user_id===self.p.user_id&&r.month===self.p.month):t==='nw_days'?(r.user_id===self.p.user_id&&r.day===self.p.day):r.user_id===self.p.user_id});
      if(ex){Object.assign(ex,self.p)}else{ex=Object.assign({id:uuid(),created_at:new Date().toISOString()},t==='settings'?{base_currency:'AED',rates:{},emergency_months:6,pin_salt:null,pin_hash:null}:t==='push_prefs'?{bills:true,owed:true,budget:true,daily:false,monthend:true,daily_time:'21:00',tz:'Asia/Dubai',last_sent:{}}:{},self.p);rows.push(ex)}
      return {data:[Object.assign({},ex)],error:null}}
    if(this.op==='delete'){var gone=rows.filter(function(r){return self.match(r)}).map(function(r){return r.id});db[t]=rows.filter(function(r){return !self.match(r)});if(t==='investments')db.transactions.forEach(function(x){if(gone.indexOf(x.investment_id)>=0)x.investment_id=null});return {data:null,error:null}}
    var out2=rows.filter(function(r){return t==='captured_payments'?self.match(r):true}).map(function(r){return Object.assign({},r)});if(this.rg)out2=out2.slice(this.rg[0],this.rg[1]+1);return {data:out2,error:null}};
  return {
    auth:{refreshSession:function(){window.__refreshed=(window.__refreshed||0)+1;return Promise.resolve(window.__refreshFail?{data:{session:null},error:{message:'Invalid Refresh Token'}}:{data:{session:session},error:null})},getSession:function(){return Promise.resolve({data:{session:session}})},
      signInWithPassword:function(c){if(c.password==='good'||(window.__good&&c.password===window.__good)){session={user:{id:uid,email:c.email,user_metadata:(session&&session.user.user_metadata)||window.__preMeta||{}}};return Promise.resolve({data:{session:session},error:null})}return Promise.resolve({data:{},error:{message:'bad'}})},
      signOut:function(){session=null;return Promise.resolve({})},
      resetPasswordForEmail:function(e,o){window.__reset={e:e,o:o};return Promise.resolve({data:{},error:null})},
      updateUser:function(u){if(!session)return Promise.resolve({data:{},error:{message:'no session'}});if(u.password){window.__pw=u.password;window.__good=u.password}if(u.data){session.user.user_metadata=Object.assign({},session.user.user_metadata||{},u.data)}return Promise.resolve({data:{user:session.user},error:null})}},
    storage:{from:function(b){return {
      upload:function(p,blob,o){if(window.__noBucket)return Promise.resolve({data:null,error:{message:'Bucket not found'}});window.__files=window.__files||{};window.__files[p]=blob.size;return Promise.resolve({data:{path:p},error:null})},
      remove:function(ps){window.__files=window.__files||{};(ps||[]).forEach(function(p){delete window.__files[p]});return Promise.resolve({data:[],error:null})},
      createSignedUrls:function(ps){return Promise.resolve({data:ps.map(function(p){return {path:p,signedUrl:'data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs='}}),error:null})}}}},
    rpc:function(n,a){if(n==='aek_mail_version')return Promise.resolve(window.__mailOn?{data:1,error:null}:{data:null,error:{message:'Could not find the function',code:'PGRST202'}});return Promise.reject(new Error('rpc not in mock'))},
    from:function(t){return new Q(t)}}
}};
