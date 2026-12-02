/* v58: small fixes. Where a loan's money first came from, so a repayment starts on the same account. */
function loanOrigAcct(id){if(!id)return '';var t=liveTx().filter(function(x){return x.loan_id===id&&x.is_adjustment&&/^(Lent to|Borrowed from) /.test(x.description||'')}).sort(function(a,b){return a.date<b.date?-1:1})[0],a=t&&acc(t.account_id);return a&&!a.archived&&a.currency===base()?a.id:''}
Object.assign(BACT,{'purch-tog':function(t){S.puOpen=S.puOpen||{};S.puOpen[t.dataset.id]=!S.puOpen[t.dataset.id];openInv(t.dataset.id)}});
