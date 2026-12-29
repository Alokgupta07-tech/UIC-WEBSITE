import assert from "node:assert/strict";
import handler from "../api/club-mail.mjs";
import {eligible,compose,sender} from "../src/lib/clubMail.mjs";
const c={id:"sample",role:"1st Place / Champion",category:"winner",event:"Test event",name:"Test Student",recipient:"test@example.com",number:"UIC-2027-00001",pdf:"JVBERi0xLjQ=",project:"Game",note:"<script>example</script>",type:"Certificate of Achievement",token:"test"}
const draft=compose(c)
assert(draft.html.includes("&lt;script&gt;")&&draft.subject.includes("Game")&&draft.html.includes("Team Unstop Igniters Club"))
for(const status of ["sent","sending","skipped"])assert(!eligible({status:"issued",emailStatus:status,recipientEmail:c.recipient}))
for(let i=23;i<=27;i++)assert(!eligible({status:"issued",emailStatus:"pending",certificateNumber:"UIC-2026-000"+i,recipientEmail:c.recipient}))
Object.assign(process.env,{VITE_SUPABASE_URL:"https://mock.invalid",VITE_SUPABASE_PUBLISHABLE_KEY:"test",RESEND_API_KEY:"mock"})
let state="pending",messages=[],admin=true
globalThis.fetch=async(url,options={})=>{
 const path=new URL(url).pathname
 const json=x=>Response.json(x)
 if(path==="/auth/v1/user")return json({id:"admin",email:sender})
 if(path.endsWith("/user_roles"))return json(admin?[{role:"admin"}]:[])
 if(path.endsWith("/certificates")){
 if(options.method==="PATCH"){
 const next=JSON.parse(options.body).email_status
 if(next==="sending"&&state!=="pending")return json([])
 state=next
 return json([{id:c.id}])
 }
 return json({status:"issued",certificate_number:c.number,recipient_email:c.recipient,recipient_name:c.name,events:{title:c.event},role:c.role,recipient_category:c.category,certificate_type:c.type,verification_token:c.token})
 }
 if(path==="/emails"){messages.push(JSON.parse(options.body));return json({id:"mock"})}
 throw Error("Unexpected request")
}
async function send(body){
 let code=200
 await handler({method:"POST",headers:{authorization:"Bearer mock"},body},{setHeader(){},status(n){code=n;return this},json(){}})
 return code
}
admin=false;assert.equal(await send(c),403);admin=true
assert.equal(await send({...c,recipient:"other@example.org"}),409)
assert.equal(await send({...c,test:sender}),200);assert.equal(state,"pending")
assert.equal(await send(c),200);assert.equal(state,"sent")
assert.equal(await send(c),409)
assert.deepEqual(messages.map(m=>m.to),[[sender],[c.recipient]])
assert.equal(messages[1].attachments[0].content,c.pdf)
console.log("Mock send, attachment, role, recipient and duplicate checks passed")
let email="wrong@example.org", sent=[]
const mock=globalThis.fetch
globalThis.fetch=async(url,options)=>{
 if(String(url).includes("openidconnect.googleapis.com"))return Response.json({email,email_verified:true})
 if(String(url).includes("gmail.googleapis.com")){
 sent.push(Buffer.from(JSON.parse(options.body).raw,"base64url").toString())
 return Response.json({id:"gmail-test"})
 }
 return mock(url,options)
}
delete process.env.RESEND_API_KEY
async function gmailTest(){
 let code=200
 await handler({method:"POST",headers:{authorization:"Bearer mock","x-club-gmail":"mock"},body:{...c,test:sender}},{setHeader(){},status(n){code=n;return this},json(){}})
 return code
}
assert.equal(await gmailTest(),403)
email=sender
assert.equal(await gmailTest(),200)
assert.equal(sent.length,1)
assert(sent[0].includes("To: "+sender+"\r\n")&&sent[0].includes(c.pdf)&&sent[0].includes(c.number+".pdf"))
console.log("Gmail mock passed")

// Simulate a new browser session with no Gmail token in the request.
Object.assign(process.env,{GMAIL_CLIENT_SECRET:"mock",GMAIL_STORAGE_KEY:"ab".repeat(32),SUPABASE_SERVICE_ROLE_KEY:"mock"})
let saved={},uid="af5bc561-51b9-4fa5-bff2-164e8398208d"
const prior=globalThis.fetch
globalThis.fetch=async(url,options={})=>{
 const path=new URL(url).pathname
 if(path==="/auth/v1/user")return Response.json({id:uid,app_metadata:saved})
 if(path==="/auth/v1/admin/users/"+uid){
 saved=JSON.parse(options.body).app_metadata
 return Response.json({id:uid,app_metadata:saved})
 }
 if(path==="/token"){
 if(options.body.get("grant_type")==="refresh_token")assert.equal(options.body.get("refresh_token"),"private-refresh")
 return Response.json({access_token:"mock",refresh_token:"private-refresh",scope:"https://www.googleapis.com/auth/gmail.send"})
 }
 return prior(url,options)
}
email="wrong@example.org"
assert.equal(await send({gmailAction:"link",code:"mock"}),400)
email=sender
assert.equal(await send({gmailAction:"link",code:"mock"}),200)
assert(saved.club_gmail&&!saved.club_gmail.includes("private-refresh"))
uid="another-admin"
assert.equal(await send({...c,test:sender}),503)
uid="af5bc561-51b9-4fa5-bff2-164e8398208d"
assert.equal(await send({...c,test:sender}),200)
assert.equal(await send({gmailAction:"forget"}),200)
assert.equal(saved.club_gmail,null)
assert.equal(await send({...c,test:sender}),503)
console.log("Saved Gmail, admin isolation, renewal and disconnect checks passed")
