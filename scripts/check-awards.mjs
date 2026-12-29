import {chromium} from "playwright"
import {createServer} from "vite"
import assert from "node:assert/strict"
import fs from "node:fs"
const server=await createServer({server:{host:"127.0.0.1",port:5197,strictPort:true},plugins:[{name:"award-test",enforce:"pre",transform(code,id){
 if(!id.endsWith("/src/main.tsx"))return
 return `import {createRoot} from "react-dom/client"
 import {QueryClient,QueryClientProvider} from "@tanstack/react-query"
 import {BrowserRouter} from "react-router-dom"
 import {CertificatesPanel} from "@/components/admin/CertificatesPanel"
 import "./index.css"
 const client=new QueryClient({defaultOptions:{queries:{enabled:false}}})
 client.setQueryData(["events-admin"],[{id:"sample",title:"Test event",eventDate:"2024-01-01"}])
 client.setQueryData(["certificates-admin","sample"],[{id:"fixture",recipientName:"Test recipient",recipientCategory:"winner",role:"1st Place / Champion",status:"issued"}])
 createRoot(document.getElementById("root")).render(<BrowserRouter><QueryClientProvider client={client}><div className="p-4"><CertificatesPanel createdBy={null}/></div></QueryClientProvider></BrowserRouter>)`
}}]})
await server.listen()
const browser=await chromium.launch({executablePath:fs.existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined,args:["--no-sandbox"]})
try{
 for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:960},reducedMotion:"reduce"})
 page.on("pageerror",e=>console.log(e.message))
 page.setDefaultTimeout(30000)
 await page.goto("http://127.0.0.1:5197")
 await page.getByRole("button",{name:"Top 5 awards"}).click()
 await page.getByText("Choose an event",{exact:true}).first().click()
 await page.getByRole("option",{name:"Test event"}).click()
 await page.getByText("1 of 5 places issued").waitFor()
 for(const place of ["4th Place","5th Place"]){
 await page.getByRole("button",{name:new RegExp(place)}).click()
 assert.equal(await page.locator("#single-category").innerText(),"Winner")
 assert((await page.locator("#single-summary").inputValue()).includes(place+" in Test event"))
 assert.equal(await page.locator("#single-cert-type").innerText(),"Certificate of Achievement")
 }
 await page.locator("#single-name").fill("Test recipient")
 await page.evaluate(()=>window.scrollTo(0,0))
 await page.screenshot({path:"/tmp/awards-"+width+".png",fullPage:true})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 console.log("Placement checks passed",width)
 await page.close()
 }
}finally{await browser.close();await server.close()}
