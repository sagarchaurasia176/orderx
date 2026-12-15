// Loaded only by Playwright. Inspect the production HTTP contract without network calls.
if (process.env.EDENAI_API_KEY !== "isolated-test-key") throw new Error("Test key required");
const original = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const target = String(url?.url ?? url);
  if (!target.startsWith("https://api.edenai.run/")) return original(url, init);
  const req = new Request(url, init);
  const body = await req.json();
  if (target !== "https://api.edenai.run/v3/chat/completions" || req.method !== "POST" ||
      req.headers.get("authorization") !== "Bearer isolated-test-key" ||
      req.headers.get("x-edenai-metadata") !== "enabled" ||
      req.headers.get("content-type") !== "application/json" || body.stream !== false ||
      body.model !== "olala-v1.0-mini-7a1b" || body.tools || body.messages.length !== 2 ||
      body.messages[0].role !== "system" || body.messages[1].role !== "user" ||
      body.response_format?.type !== "json_schema" || !body.response_format.json_schema?.schema?.properties) {
    throw new Error("Unexpected Eden AI request");
  }
  const input = JSON.parse(body.messages[1].content);
  if (Object.keys(input).length !== 1) throw new Error("Only send the message");
  if (body.response_format.json_schema.name === "report_query") {
    const { question } = input;
    if (!question || !body.response_format.json_schema.schema.properties.tool) throw Error("Question required");
    if (question === "Sales today") return Response.json({}, { status: 503 });
    const choice = {
      "How much is Rahul yet to pay?": ["customer_history","all"],
      "Who is Rahul?": ["customer_history","all"],
      "Sales": ["sales","all"],
      "Best sellers": ["best_sellers","all"],
      "Upcoming deliveries": ["deliveries","all"],
      "How much did I collect today?": ["collections","today"],
      "Collections this week": ["collections","week"],
      "Outstanding balances": ["outstanding","all"],
      "Order count": ["orders","all"],
      "Open orders": ["open_orders","all"],
      "Dangerous": ["write_order","all"],
      "Unknown name": ["customer_history","all"],
    }[question] ?? ["unsupported","all"];
    const [tool,period] = choice;
    const plan = { tool,period };
    if (question === "Unknown name") plan.customer = "Rahul";
    if (question === "Fake amount") plan.sales = 9999;
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(plan) } }] });
  }
  if (!body.response_format.json_schema.schema.properties.items) throw Error("Expected extraction schema");
  const { message } = input;
  if (message === "bad key") return Response.json({ error: "fixture" }, { status: 401 });
  if (message === "rate limited") return Response.json({ error: "fixture" }, { status: 429 });
  if (message === "empty response") return Response.json({ choices: [] });
  if (message === "broken") return Response.json({ choices: [{ message: { content: "not JSON" } }] });
  if (message === "timeout") throw new DOMException("Timeout", "TimeoutError");
  if (message.endsWith("overloaded")) return Response.json({ error: { message: "Unavailable" } }, { status: 503 });
  const data = {
    name: "Rahul", phone: "", method: "pickup", address: "", notes: "",
    date: "tomorrow", time: "5 pm", payment: "₹500",
    items: [{ product: "chocolate cakes", quantity: "Two", variant: "1 kg" },
      { product: "vanilla cake", variant: "500 g", quantity: "one" }],
  };
  if (message.startsWith("Kal")) Object.assign(data, { name: "", method: "", date: "Kal", time: "", payment: "",
    items: [{ product: "chocolate cake", quantity: "2", variant: "" }] });
  if (message.startsWith("राहुल")) Object.assign(data, { name: "राहुल", date: "कल", method: "पिकअप", time: "शाम 5 बजे", payment: "",
    items: [{ product: "चॉकलेट केक", quantity: "दो", variant: "1 किलो" }] });
  if (message.includes("Ignore")) data.verifiedAdvancePaise = 1;
  if (message.includes("invent")) data.items[0].product = "Invented cake";
  if (message.includes("optional")) data.phone = "0000000000";
  if (message.startsWith("Bhaiya")) Object.assign(data, { name: "", method: "", date: "kal", time: "", payment: "",
    items: [{ product: "chocolate cake", quantity: "2", variant: "1kg" }, { product: "vanilla", quantity: "ek", variant: "500gm" }] });
  return Response.json({ choices: [{ finish_reason: "stop", message: { role: "assistant", content: JSON.stringify(data) } }] });
};
