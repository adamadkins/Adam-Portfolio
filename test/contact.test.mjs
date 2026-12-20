import test from "node:test";
import assert from "node:assert/strict";
import {onRequestPost,inquiryMessage,confirmationMessage,pingFor} from "../functions/api/contact.js";
const fields={name:"Adam <test>",email:"adam@example.com",project_type:"New website",message:"Hello, I would like a website.",_e:"9000"};
function setup(options={}) {
 const sent=[];
 const confirmations=[];
 const keys=[];
 const env={CONTACT_RATE_LIMIT:{limit:async ({key})=>{keys.push(key);return {success: key.startsWith("contact-confirm:") ? options.confirmAllowed!==false : options.allowed!==false};}},CONTACT_EMAIL:{send:async m=>{sent.push(m);if(options.error)throw Error("private provider details");return options.result??{messageId:"test-1"};}},CONTACT_CONFIRMATION_EMAIL:{send:async m=>{confirmations.push(m);if(options.confirmError)throw Object.assign(Error("private confirmation error"),{code:"E_FAKE"});return options.confirmResult??{messageId:"receipt-1"};}}};
 if(options.noReceiptBinding)delete env.CONTACT_CONFIRMATION_EMAIL;
 return {env,sent,confirmations,keys};
}
function request(data=fields,headers={}) {
 return new Request("https://tlt-studios.com/api/contact",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json","Origin":"https://tlt-studios.com","CF-Connecting-IP":"192.0.2.1",...headers},body:new URLSearchParams({...data,_form_started_at:data._form_started_at ?? String(Date.now()-5000),...("_e" in data ? {} : {_e:"9000"})})});
}
test("sends a branded multipart inquiry to the fixed inbox, using safe Reply-To",async()=>{
 const {env,sent}=setup();
 const r=await onRequestPost({request:request({...fields,to:"attacker@example.com",from:"attacker@example.com"}),env});
 assert.equal(r.status,200);assert.equal((await r.json()).accepted,true);
 assert.equal(sent.length,1);assert.equal(sent[0].to,"hello@tlt-studios.com");
 assert.equal(sent[0].from.email,"forms@tlt-studios.com","the notification comes from its own address, not hello@ to hello@");assert.equal(sent[0].replyTo.email,fields.email);
 assert.match(sent[0].html,/Adam &lt;test&gt;/);assert.ok(!sent[0].html.includes("Adam <test>"));
 assert.match(sent[0].text,/Hello, I would like/);
});
test("cross-origin submission is rejected before any send",async()=>{
 const {env,sent}=setup();assert.equal((await onRequestPost({request:request(fields,{Origin:"https://evil.example"}),env})).status,403);assert.equal(sent.length,0);
});
test("honeypot returns generic success without sending",async()=>{
 const {env,sent}=setup();assert.equal((await onRequestPost({request:request({...fields,_honey:"bot"}),env})).status,200);assert.equal(sent.length,0);
});
test("rate limit returns retry information without sending",async()=>{
 const {env,sent}=setup({allowed:false});const r=await onRequestPost({request:request(),env});assert.equal(r.status,429);assert.equal(r.headers.get("Retry-After"),"60");assert.equal(sent.length,0);
});
test("invalid fields and header injection are rejected",async()=>{
 for(const update of [{email:"a@example.com\r\nBcc: x@example.com"},{name:"A\r\nB"},{message:"short"},{project_type:"untrusted"},{message:"x".repeat(4001)}]){
 const {env,sent}=setup();assert.equal((await onRequestPost({request:request({...fields,...update}),env})).status,400);assert.equal(sent.length,0);
 }
});
test("oversized streamed bodies are rejected",async()=>{
 const {env,sent}=setup();assert.equal((await onRequestPost({request:request({...fields,message:"x".repeat(66000)}),env})).status,413);assert.equal(sent.length,0);
});
test("missing configuration fails closed",async()=>{
 assert.equal((await onRequestPost({request:request(),env:{}})).status,503);
});
test("provider errors and missing acceptance do not claim success or leak details",async()=>{
 for(const options of [{error:true},{result:{}}]){
 const {env}=setup(options);const r=await onRequestPost({request:request(),env});assert.equal(r.status,502);const b=await r.json();assert.equal(b.accepted,false);assert.ok(!b.message.includes("private provider"));
 }
});
test("native form submission receives a branded HTML result",async()=>{
 const {env}=setup();const r=await onRequestPost({request:request(fields,{Accept:"text/html"}),env});assert.equal(r.status,200);assert.match(r.headers.get("Content-Type"),/text\/html/);assert.match(await r.text(),/inquiry-receipt/);
});
test("email message escapes script markup and preserves newlines",()=>{
 const m=inquiryMessage({...fields,message:"<script>alert(1)</script>\nNext line"});assert.ok(!m.html.includes("<script>"));assert.match(m.html,/&lt;script&gt;/);assert.match(m.html,/<br>Next line/);
});

test("receipts are sent only after the studio notification and use the verified sender",async()=>{
 const {env,sent,confirmations,keys}=setup();
 const res=await onRequestPost({request:request(),env});const body=await res.json();
 assert.equal(res.status,200);assert.equal(body.accepted,true);assert.match(body.message,/confirmation email/);
 assert.equal(sent.length,1);assert.equal(confirmations.length,1);
 assert.equal(confirmations[0].to,fields.email);
 assert.equal(confirmations[0].from.email,"hello@tlt-studios.com");
 assert.equal(confirmations[0].replyTo.email,"hello@tlt-studios.com");
 assert.equal(confirmations[0].attachments[0].contentId,"tlt-logo");
 assert.equal(confirmations[0].attachments[0].type,"image/png");
 assert.match(confirmations[0].html,/src="cid:tlt-logo"/);
 assert.match(sent[0].html,/src="cid:tlt-logo"/);
 // A string is sent as quoted-printable text, which Gmail shows as a broken image.
 assert.ok(sent[0].attachments[0].content instanceof ArrayBuffer);
 assert.ok(keys.includes("contact-confirm:"+fields.email.toLowerCase()));
});
test("acknowledgement escapes visitor name, supports plain text and does not echo arbitrary project message",()=>{
 const m=confirmationMessage({...fields,name:"<img src=x onerror=alert(1)>",message:"<script>something bad</script>"});
 assert.ok(!m.html.includes("<img src=x onerror="));assert.match(m.html,/&lt;img/);
 assert.ok(!m.html.includes("<script>"));
 assert.match(m.text,/No payment is due/);
 assert.ok(!m.text.includes("something bad"));
});
test("failed or missing confirmation still keeps the already accepted inquiry",async()=>{
 for(const options of [{confirmError:true},{confirmResult:{}},{noReceiptBinding:true},{confirmAllowed:false}]){
   const {env,sent,confirmations}=setup(options);
   const res=await onRequestPost({request:request(),env});const body=await res.json();
   assert.equal(res.status,200);assert.equal(body.accepted,true);
   assert.equal(sent.length,1);
   assert.match(body.message,/inquiry has been submitted/);
   if(options.confirmError||options.noReceiptBinding||options.confirmAllowed===false)
     assert.match(body.message,/couldn't send a separate confirmation/);
 }
});
test("invalid, cross-site, honeypot, failed inbox notifications never send visitor confirmations",async()=>{
 const samples=[
  {req:request({ ...fields,message:"bad" })},
  {req:request(fields,{Origin:"https://evil.example"})},
  {req:request({...fields,_honey:"hidden"})},
 ];
 for(const {req} of samples){const {env,confirmations}=setup();await onRequestPost({request:req,env});assert.equal(confirmations.length,0);}
 const {env,confirmations}=setup({error:true});await onRequestPost({request:request(),env});assert.equal(confirmations.length,0);
});
test("inline email logo is a complete, valid PNG identical to the site icon",async()=>{
 const {crc32}=await import("node:zlib");const {readFileSync}=await import("node:fs");
 const png=Buffer.from(confirmationMessage(fields).attachments[0].content);
 assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
 let i=8,types=[];
 while(i<png.length){
  const n=png.readUInt32BE(i),type=png.subarray(i+4,i+8);
  assert.ok(i+12+n<=png.length,"truncated "+type);
  assert.equal(crc32(png.subarray(i+4,i+8+n))>>>0,png.readUInt32BE(i+8+n),"bad CRC in "+type);
  types.push(type.toString());i+=12+n;
 }
 assert.equal(types[0],"IHDR");assert.equal(types.at(-1),"IEND");
 assert.ok(png.equals(readFileSync(new URL("../apple-touch-icon.png",import.meta.url))));
});
test("navy headers survive Gmail dark mode without wrapping the logo",()=>{
 for(const m of [inquiryMessage(fields),confirmationMessage(fields)]){
  assert.match(m.html,/<body class="body"/);assert.match(m.html,/u \+ \.body \.gmail-difference/);
  assert.match(m.html,/bgcolor="#14202e" style="[^"]*background-image:linear-gradient\(#14202e,#14202e\)/);
  for(const wrapped of m.html.split('<div class="gmail-difference">').slice(1))
   assert.ok(!wrapped.split("</div></div>")[0].includes("cid:tlt-logo"),"logo must not be color-blended");
 }
});

test("a reply from a demo's page names the demo and builds the message from its fields",async()=>{
 const {env,sent,confirmations}=setup();
 const demo={name:"Chloe",email:"chloe@example.com",project_type:"Demo website",demo:"farmers-daughter",business:"Farmer's Daughter Coffee Company",phone:"(304) 555-0100",meet_time:"Tuesday after 2pm",message:""};
 const r=await onRequestPost({request:request(demo),env});
 assert.equal(r.status,200);assert.equal((await r.json()).accepted,true);
 assert.equal(sent[0].subject,"Demo reply: Farmer's Daughter Coffee Company");
 assert.match(sent[0].text,/https:\/\/demo\.tlt-studios\.com\/farmers-daughter\//);
 assert.match(sent[0].text,/Phone: \(304\) 555-0100/);assert.match(sent[0].text,/Google Meet: Tuesday after 2pm/);
 assert.equal(sent[0].replyTo.email,"chloe@example.com");
 assert.match(confirmations[0].text,/Making your demo website yours/);
 // Just a name and email is enough.
 const quick=setup();
 assert.equal((await onRequestPost({request:request({name:"Chloe",email:"chloe@example.com",project_type:"Demo website",demo:"farmers-daughter"}),env:quick.env})).status,200);
 assert.match(quick.sent[0].text,/Phone: not given/);
});
test("a demo reply opened without a demo link is still accepted",async()=>{
 const {env,sent}=setup();
 const response=await onRequestPost({request:request({name:"Chloe",email:"chloe@example.com",project_type:"Demo website",demo:"",phone:"(304) 555-0100",site:"chloe.com"}),env});
 assert.equal(response.status,200);assert.equal(sent.length,1);
 assert.equal(sent[0].subject,"Demo reply: Chloe");assert.match(sent[0].text,/opened without a demo link/);assert.match(sent[0].text,/Website: chloe\.com/);
});
test("demo replies reject bad demo addresses, phone numbers and header injection",async()=>{
 const base={name:"Chloe",email:"chloe@example.com",project_type:"Demo website",demo:"farmers-daughter"};
 for(const update of [{demo:"../admin"},{demo:"Farmers"},{phone:"call me <script>"},{business:"A\r\nBcc: x@example.com"},{meet_time:"x\r\ny"},{site:"a b"},{site:"x<y"},{message:"x".repeat(3001)}]){
  const {env,sent}=setup();assert.equal((await onRequestPost({request:request({...base,...update}),env})).status,400,JSON.stringify(update));assert.equal(sent.length,0);
 }
});

test("the conversation's project details are folded into the message",async()=>{
 const {env,sent}=setup();
 const body=new URLSearchParams({_e:"9000",name:"Chloe",email:"chloe@example.com",project_type:"Website redesign",message:"",site:"chloe.com",colors:"sage and cream"});
 for(const value of ["Stripe","Squarespace"])body.append("tools",value);
 body.append("changes","A fresh new look");
 const response=await onRequestPost({request:new Request("https://tlt-studios.com/api/contact",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json","Origin":"https://tlt-studios.com","CF-Connecting-IP":"203.0.113.9"},body}),env});
 assert.equal(response.status,200);
 assert.match(sent[0].text,/Current website: chloe\.com/);assert.match(sent[0].text,/Wants to change: A fresh new look/);
 assert.match(sent[0].text,/Currently uses: Stripe, Squarespace/);assert.match(sent[0].text,/Colors: sage and cream/);
});
test("the kind of business and its name lead the details",async()=>{
 const {env,sent}=setup();
 const r=await onRequestPost({request:request({...fields,message:"",kind:"Café or restaurant",business:"Juniper & Rye"}),env});
 assert.equal(r.status,200);
 assert.match(sent[0].text,/^Business: Juniper & Rye \(Café or restaurant\)$/m);
 assert.match(sent[0].html,/Juniper &amp; Rye/);
 const other=setup();
 await onRequestPost({request:request({...fields,kind:"Something else"}),env:other.env});
 assert.match(other.sent[0].text,/^Kind of business: Something else$/m);assert.match(other.sent[0].text,/In their words:\nHello, I would like/);
});
test("an inquiry from someone who came from the games says so",async()=>{
 const {env,sent}=setup();
 assert.equal((await onRequestPost({request:request({...fields,from:"games"}),env})).status,200);
 assert.match(sent[0].text,/^Found the studio through Little Things Games$/m);assert.match(sent[0].text,/In their words:\nHello, I would like/);
 const other=setup();
 await onRequestPost({request:request({...fields,from:"somewhere"}),env:other.env});
 assert.doesNotMatch(other.sent[0].text,/Little Things Games/);
 const short=setup();
 assert.equal((await onRequestPost({request:request({...fields,message:"hi",from:"games"}),env:short.env})).status,400);
});
test("project details are validated",async()=>{
 for(const update of [{site:"not a url"},{site:"x<y"},{colors:"a\r\nb"},{colors:"x".repeat(151)},{vibe:"<script>"},{kind:"Bank"},{business:"<b>Shop</b>"},{business:"A\nB"},{business:"x".repeat(121)}]){
  const {env,sent}=setup();
  assert.equal((await onRequestPost({request:request({...fields,...update}),env})).status,400,JSON.stringify(update));assert.equal(sent.length,0);
 }
});
test("careers form silently discards submissions that are too fast",async()=>{
 const {env,sent}=setup();
 const r=await onRequestPost({request:request({_e:"9000",name:"Jamie Cole",email:"jamie@example.com",project_type:"Joining the team",message:"I would like to work with the studio.",_form_started_at:String(Date.now())}),env});
 assert.equal(r.status,200);assert.equal((await r.json()).accepted,true);assert.equal(sent.length,0);
});
test("careers form silently discards obvious adult-content spam",async()=>{
 const {env,sent}=setup();
 const r=await onRequestPost({request:request({_e:"9000",name:"Jamie Cole",email:"jamie@example.com",project_type:"Joining the team",message:"Peculiar article, exactly what I was looking for. xnxx",_form_started_at:String(Date.now()-5000)}),env});
 assert.equal(r.status,200);assert.equal((await r.json()).accepted,true);assert.equal(sent.length,0);
});
test("join the team: phone, role, and resume link fold into a job-interest email, with no project receipt",async()=>{
 const {env,sent,confirmations}=setup();
 const r=await onRequestPost({request:request({_e:"9000",name:"Jamie Cole",email:"jamie@example.com",project_type:"Joining the team",phone:"(606) 555-0123",role:"Web design",link:"https://drive.google.com/x",message:"I design websites and love small businesses."}),env});
 assert.equal(r.status,200);assert.match((await r.json()).message,/when the studio starts hiring/i);
 assert.equal(sent[0].subject,"Join the team: Jamie Cole (Web design)");
 assert.match(sent[0].text,/Resume or portfolio: https:\/\/drive\.google\.com\/x/);assert.match(sent[0].text,/Phone: \(606\) 555-0123/);
 assert.equal(confirmations.length,0);
 const bad=setup();assert.equal((await onRequestPost({request:request({_e:"9000",name:"J",email:"j@example.com",project_type:"Joining the team",link:"java script:<x>",message:"Hello there friends."}),env:bad.env})).status,400);assert.equal(bad.sent.length,0);
});

test("spam is dropped quietly: no page time, too fast, a link for a name, or spam words",async()=>{
 const drop=[{...fields,_e:undefined},{...fields,_e:"800"},{...fields,name:"https://live.cableavporn.com",email:"randi@hotmail.com"},{...fields,message:"Best online casino bonus, click here today"},{...fields,site:"live.cableavporn.com"}];
 for(const d of drop){const clean=d;const {env,sent}=setup();const r=await onRequestPost({request:request(clean),env});assert.equal(r.status,200);assert.equal((await r.json()).accepted,true,"a bot learns nothing");assert.equal(sent.length,0,JSON.stringify(clean).slice(70));}
 const {env,sent}=setup();await onRequestPost({request:request({...fields,message:"We sell slot machines repair? No, we're a bakery in Ashland and need a site."}),env});assert.equal(sent.length,1,"a real message gets through");
});

test("an accepted inquiry leaves a notification for the portal to push; no database, or an error, changes nothing", async () => {
 const lines=[];
 const DB={prepare:(sql)=>({bind:(...args)=>({run:async()=>{lines.push({sql,args});}})})};
 const {env,sent}=setup();env.DB=DB;
 const r=await onRequestPost({request:request(),env});
 assert.equal(r.status,200);assert.equal(sent.length,1);
 assert.equal(lines.length,1);
 assert.match(lines[0].sql,/INSERT INTO studio_pings/);
 assert.equal(lines[0].args[0],"inquiry");
 assert.match(lines[0].args[1],/^New project inquiry from /);
 assert.equal(lines[0].args[3],"/");
 const broken=setup();broken.env.DB={prepare:()=>{throw Error("no such table: studio_pings");}};
 assert.equal((await onRequestPost({request:request(),env:broken.env})).status,200,"a database problem never stops the form");
 assert.deepEqual(pingFor({project_type:"Joining the team",subject:"Join the team: Pat (Design)",message:"Would like to work with the studio: Design.\n\nPhone: 555"},true,"").title,"Join the team: Pat (Design)");
 assert.equal(pingFor({project_type:"Demo website",subject:"Demo reply: Pour House",message:"x"},false,"Love it!").url,"/#demos-page");
});
test("every plan on the contact form, and every package link, is a project type the server accepts",async()=>{
 const {readFileSync}=await import("node:fs");
 const plans=[...readFileSync(new URL("../contact.html",import.meta.url),"utf8").matchAll(/name="plan" value="([^"]+)"/g)].map(m=>m[1].replaceAll("&amp;","&"));
 const links=Object.values(JSON.parse(readFileSync(new URL("../inquiry.js",import.meta.url),"utf8").match(/const choices = (\{[^}]+\})/)[1].replace(/([{,])([a-z-]+|"[a-z-]+"):/g,(_,a,k)=>a+JSON.stringify(k.replaceAll('"',""))+":")));
 assert.ok(plans.includes("Online booking ($15/mo)"));
 assert.ok(plans.includes("Rewards ($15/mo)"));
 assert.ok(links.includes("Rewards ($15/mo)"),"?package=rewards picks Rewards");
 assert.ok(plans.includes("Online booking and rewards ($25/mo)") && links.includes("Online booking and rewards ($25/mo)"),"the bundle is on the form and has a link");
 for(const type of new Set([...plans,...links])){
  const {env}=setup();
  const r=await onRequestPost({request:request({...fields,project_type:type}),env});
  assert.equal(r.status,200,type);
 }
});
