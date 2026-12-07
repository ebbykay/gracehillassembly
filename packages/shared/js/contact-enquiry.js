(() => {
 const form=document.getElementById('enquiry-form'), status=document.getElementById('enquiry-status');
 if(!form||!status)return;
 const fields=form.querySelector('fieldset'), endpoint='https://gracehill-api-staging.onrender.com/public/enquiries';
 fetch(endpoint,{signal:AbortSignal.timeout(90000)}).then(r=>r.ok?r.json():null).then(data=>{if(data?.available){fields.disabled=false;status.textContent='Send a general enquiry to the church.';}else status.textContent='Online enquiries are not available yet. Please use the church contact details.';}).catch(()=>{status.textContent='Online enquiries are temporarily unavailable. Please use the church contact details.';});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(fields.disabled)return;
  const data=Object.fromEntries(new FormData(form));data.consent=data.consent==='on';
  fields.disabled=true;status.textContent='Sending enquiry…';
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
   const result=await r.json();
   if(!r.ok)throw Error('not accepted');
   status.textContent=(result.stored?'Enquiry recorded. Reference: ':'Enquiry accepted for delivery. Reference: ')+result.reference+(result.notificationAccepted===false?' — administrator email notification could not be sent.':'')+(result.receiptAccepted?' — email acknowledgement accepted for delivery.':' — email acknowledgement could not be sent.');
   form.reset();
  }catch{status.textContent='Delivery could not be confirmed. Please contact the church directly before retrying.';}
  finally{fields.disabled=false;}
 });
})();
