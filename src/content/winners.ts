import type { Achievement } from "@/services/achievements";

export const christmasId="7bd2c371-214f-4e7a-a2d7-312c901c42e8";
export const winners: Achievement[] = [
 ["Rahul Mahaseth","Rato Rath: Keep It Standing","Guide the festival chariot through Patan, Nepal, keeping it upright as you pull it along the procession route.","https://rato-rath-jatra.vercel.app/"],
 ["Sagnik Mridha","Pitha Utsav","Run a Bengali festival stall, cook traditional pithas and keep the business afloat in this 2D cooking game.","https://dr-hackersmm006.github.io/pitha-utsav/"],
 ["Sagar Choudhary","Hit Me","Turn incoming hits into powers and take on eight rocket towers in a game that rewards getting hit.","https://hit-me-beehive.vercel.app/"],
 ["Segabandi Prasanna Rani","Mana Oori Sankranti: The Ninth Dot","Help Tara reunite a Telugu village through one continuous rangoli pattern over three days of Sankranti.","https://mana-oori-sankranti.vercel.app"],
 ["Chakka Kaushal","Colour Riot","Team up in a three-on-three Holi battle and spray coloured powder to claim more of the town square than your rivals.","https://kaushal-ops.itch.io/colour-riot"],
].map(([student_name,project_name,description,live_url],i)=>({
 id:"christmas-"+(i+1),event_id:christmasId,events:{title:"Coding in Christmas"},rank:i+1,student_name,project_name,description,live_url,published:true,avatar_url:null,thumbnail_url:null,repo_url:null
}));
