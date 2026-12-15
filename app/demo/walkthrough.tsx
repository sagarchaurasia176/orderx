import { VideoPlayer } from "./video-player";
import "./walkthrough.css";

export function Walkthrough() {
  return (
    <section id="walkthrough" aria-labelledby="walkthrough-title" className="wrap walkthrough">
      <h2 className="sr-only" id="walkthrough-title">From a customer message to a confirmed order</h2>
      <VideoPlayer/>
      <div className="walkthrough-info">
        <p><strong>OrderX walkthrough.</strong> Paste a message, choose Generate draft, check the catalogue prices and confirm.</p>
        <details>
          <summary>Video transcript</summary>
          <div className="walkthrough-transcript">
            <p>Instrumental music plays. Three cakes appear beside a message from Rahul.</p>
            <p>The bakery owner pastes Rahul’s message into OrderX on 20 December.</p>
            <blockquote>“Rahul here. Two 1 kg chocolate cakes and one 500 g vanilla cake for pickup tomorrow at 5 pm. Paid ₹500.”</blockquote>
            <p>When the owner chooses Generate draft, OrderX fills in Rahul’s name, the cakes, their sizes and quantities, and pickup on 21 December at 5 pm. The owner can edit each detail.</p>
            <p>OrderX matches the cakes to the bakery’s catalogue. Two chocolate cakes at ₹800 each and one vanilla cake at ₹400 bring the total to ₹2,000.</p>
            <p>The full ₹2,000 stays due until the owner checks the payment records and verifies receipt of ₹500. The balance drops to ₹1,500.</p>
            <p>The owner confirms the order. Rahul’s customer record now shows the cakes, pickup time and remaining balance.</p>
            <p>Three cakes. One order. Try a sample order in OrderX.</p>
          </div>
        </details>
      </div>
    </section>
  );
}
