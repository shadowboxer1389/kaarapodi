import { useEffect, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { inr } from "../api";

interface Props { upiId: string; name: string; amount: number; note: string; children?: ReactNode }

// Shows only the first two letters of the UPI ID, then stars, then the bank part.
const maskUpi = (id: string) => {
  const [name, bank = ""] = id.split("@");
  return name.slice(0, 2) + "*".repeat(Math.max(name.length - 2, 4)) + (bank ? "@" + bank : "");
};

// Phones: buttons that open the customer's own UPI app. Computers: a QR code to scan with a phone.
export default function UpiPay({ upiId, name, amount, note, children }: Props) {
  const [qr, setQr] = useState("");

  const q = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  const generic = `upi://pay?${q}`;
  const apps: [string, string][] = [
    ["Google Pay", `gpay://upi/pay?${q}`],
    ["PhonePe", `phonepe://pay?${q}`],
    ["Paytm", `paytmmp://pay?${q}`],
    ["Other UPI app", generic],
  ];

  useEffect(() => {
    if (!upiId) { setQr(""); return; }
    let live = true;
    QRCode.toDataURL(generic, { width: 240, margin: 2 }).then(u => { if (live) setQr(u); }).catch(() => { if (live) setQr(""); });
    return () => { live = false; };
  }, [generic, upiId]);

  if (!upiId) return <p className="mt-3 border-2 border-dashed border-maroon p-3">UPI ID not set up yet. Please contact us to pay.</p>;

  return (
    <div className="mt-3 border-2 border-dashed border-maroon bg-ivory p-4 text-center">
      <p className="font-bold text-maroon">Pay {inr(amount)} by UPI</p>

      <div className="md:hidden">
        <p className="text-sm mb-2">Tap your UPI app. The amount is filled in for you.</p>
        <div className="grid grid-cols-2 gap-2">
          {apps.map(([label, href]) => <a key={label} href={href} className="btn-sm text-center">{label}</a>)}
        </div>
      </div>

      <div className="hidden md:block">
        <p className="text-sm mb-2">Scan this QR code with any UPI app on your phone. The amount is filled in for you.</p>
        {qr
          ? <img src={qr} alt={`UPI QR code to pay ${inr(amount)}`} width={220} height={220} className="mx-auto border-2 border-ink bg-white" />
          : <p className="text-sm">Preparing QR code…</p>}
      </div>

      <p className="mt-3 text-sm">UPI ID: <b>{maskUpi(upiId)}</b></p>
      <p className="text-xs mt-2 opacity-75 md:hidden">If a button does nothing, that app isn't installed on your phone. Try another one, or use "Other UPI app".</p>
      {children}
    </div>
  );
}