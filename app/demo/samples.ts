type Item = {
  name: string;
  variant: string;
  quantity: number;
  unitPaise: number;
  image: "chocolate" | "vanilla" | "tee" | "cap";
};

export type Sample = {
  shop: "Bakery" | "Clothing";
  customer: string;
  time: string;
  message: string;
  pickup: string;
  note?: string;
  items: Item[];
};

export const samples: Sample[] = [
  {
    shop: "Bakery",
    customer: "Rahul",
    time: "10:24 AM",
    message: "Rahul here. Two 1 kg chocolate cakes and one 500 g vanilla cake for pickup tomorrow at 5 pm. Paid ₹500.",
    pickup: "Tomorrow at 5 pm",
    note: "Rahul mentioned ₹500. The full amount stays due until you verify the payment.",
    items: [
      { name: "Chocolate Cake", variant: "1 kg", quantity: 2, unitPaise: 80000, image: "chocolate" },
      { name: "Vanilla Cake", variant: "500 g", quantity: 1, unitPaise: 40000, image: "vanilla" },
    ],
  },
  {
    shop: "Clothing",
    customer: "Aisha",
    time: "11:08 AM",
    message: "Hi, Aisha here! Can I get two sage green tees in size M and a navy cap? I’ll pick them up today at 6 pm.",
    pickup: "Today at 6 pm",
    items: [
      { name: "Sage Green Tee", variant: "Size M", quantity: 2, unitPaise: 60000, image: "tee" },
      { name: "Navy Cap", variant: "One size", quantity: 1, unitPaise: 35000, image: "cap" },
    ],
  },
];

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const price = (paise: number) => inr.format(paise / 100);
export const lineTotal = (item: Item) => item.quantity * item.unitPaise;
export const orderTotal = (sample: Sample) =>
  sample.items.reduce((sum, item) => sum + lineTotal(item), 0);
