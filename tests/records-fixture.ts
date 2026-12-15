import { randomUUID } from "node:crypto";
import { createConnection } from "mongoose";
import { expect, type BrowserContext } from "@playwright/test";
import { login } from "./owner";

const names = ["Aarav Shah","Aditi Mehta","Ananya Kapoor","Arjun Rao","Avni Joshi","Dev Nair","Diya Sen","Isha Patel","Kabir Singh","Kiara Jain","Maya Anand","Mira Sharma"];
const products = ["Almond Biscotti","Apple Crumble","Banana Bread","Black Forest Cake","Blueberry Cheesecake","Brownie Box","Butter Croissant","Carrot Cake","Chocolate Cake","Coffee Cake","Lemon Tart","Vanilla Cake"];

export async function manyRecords(context: BrowserContext, origin: string) {
  const ownerId = randomUUID();
  await login(context,origin,ownerId);
  const response = await context.request.post(origin + "/api/business",{ headers: { Origin:origin },
    data: { name:"Sunday Bakery",category:"Bakery",currency:"INR",timeZone:"Asia/Kolkata" } });
  expect(response.ok()).toBeTruthy();
  const db = await createConnection("mongodb://127.0.0.1:31871/orderx_test").asPromise();
  const catalogue = db.collection<{ _id: string; ownerId: string }>("products");
  const orders = db.collection<{ _id: string; ownerId: string }>("orders");
  try {
    for (let n=0; n<10000; n+=500) {
      const batch = Array.from({length:500},(_,i) => n+i);
      const items = batch.map(i => ({
        _id: randomUUID(), ownerId, version:0, archived:false, category: i%3 ? "Cakes" : "Pastries",
        name: products[i] ?? "Zest " + String(i).padStart(5,"0"), description:"Baked to order",
        variants:[{id:randomUUID(),label:i%3 ? "1 kg" : "Box of 6",pricePaise:(420+i%10*40)*100,available:i%6!==2}],
      }));
      await catalogue.insertMany(items);
      const records = batch.map(i => {
        const createdAt = new Date(Date.UTC(2026,11,16,11,0,-i)).toISOString();
        const price = items[i-n].variants[0].pricePaise;
        const cancelled = i%13===4;
        return { _id:randomUUID(),ownerId,version:0,createdAt,businessDate:"2026-12-16",
          reference:"OX-"+String(i).padStart(12,"0"),status:cancelled?"Cancelled":i%2?"Completed":"Preparing",
          customer:{id:randomUUID(),name:names[i] ?? "Zoya " + String(i).padStart(5,"0"),phone:"0"+String(9876500000+i)},
          payments:[{amountPaise:i%2 || cancelled ? price : 10000,recordedAt:createdAt}],currency:"INR",timeZone:"Asia/Kolkata",
          fulfillment:"Pickup",totalPaise:price,items:[] };
      });
      await orders.insertMany(records);
    }
  } finally { await db.close(); }
  return async () => {
    const cleanup = await createConnection("mongodb://127.0.0.1:31871/orderx_test").asPromise();
    try {
      for (const name of ["products","orders"]) await cleanup.collection(name).deleteMany({ownerId});
    } finally { await cleanup.close(); }
  };
}
