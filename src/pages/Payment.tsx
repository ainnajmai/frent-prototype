import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { LogoButton } from "@/components/LogoButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Wallet, Smartphone } from "lucide-react";
import { toast } from "sonner";

const Payment = () => {
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [selectedEwallet, setSelectedEwallet] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");

  const totalAmount = localStorage.getItem("bookingAmount") || "150";

  const ewallets = [
    { id: "tng", name: "Touch 'n Go eWallet", color: "#015ABF" },
    { id: "grabpay", name: "GrabPay", color: "#00B14F" },
    { id: "boost", name: "Boost", color: "#EE2E24" },
  ];

  const handlePayment = () => {
    if (paymentMethod === "card") {
      if (!cardNumber || !cardName || !expiryDate || !cvv) {
        toast.error("Please fill in all card details");
        return;
      }
    } else if (paymentMethod === "ewallet" && !selectedEwallet) {
      toast.error("Please select an e-wallet");
      return;
    }
    
    toast.success("Payment processed successfully!");
    setTimeout(() => navigate("/trip-confirmation"), 1000);
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <PageBanner showBack>Payment</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Logo Button */}
          <div className="flex justify-start">
            <LogoButton />
          </div>

          {/* Payment Method */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Payment Method</h4>
            </CardHeader>
            <CardContent className="space-y-4">
              <button
                onClick={() => {
                  setPaymentMethod("card");
                  setSelectedEwallet(null);
                }}
                className={`w-full flex items-center space-x-3 p-4 rounded-lg border-2 transition-all ${
                  paymentMethod === "card"
                    ? "border-primary bg-card"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                <div className={`p-2 rounded-lg ${paymentMethod === "card" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium text-foreground">Credit/Debit Card</div>
                  <div className="text-sm text-muted-foreground">Visa, Mastercard, AMEX</div>
                </div>
                {paymentMethod === "card" && (
                  <div className="w-4 h-4 rounded-full bg-nature" />
                )}
              </button>

              <button
                onClick={() => setPaymentMethod("ewallet")}
                className={`w-full flex items-center space-x-3 p-4 rounded-lg border-2 transition-all ${
                  paymentMethod === "ewallet"
                    ? "border-primary bg-card"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                <div className={`p-2 rounded-lg ${paymentMethod === "ewallet" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium text-foreground">E-Wallet</div>
                  <div className="text-sm text-muted-foreground">Touch 'n Go, GrabPay, Boost</div>
                </div>
                {paymentMethod === "ewallet" && (
                  <div className="w-4 h-4 rounded-full bg-nature" />
                )}
              </button>
            </CardContent>
          </Card>

          {/* Card Details */}
          {paymentMethod === "card" && (
            <Card className="shadow-card">
              <CardHeader>
                <h4 className="text-lg font-heading font-semibold">Card Details</h4>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="cardNumber">Card Number</Label>
                  <Input
                    id="cardNumber"
                    placeholder="1234 5678 9012 3456"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    maxLength={19}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cardName">Cardholder Name</Label>
                  <Input
                    id="cardName"
                    placeholder="JOHN DOE"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiry">Expiry Date</Label>
                    <Input
                      id="expiry"
                      placeholder="MM/YY"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      maxLength={5}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cvv">CVV</Label>
                    <Input
                      id="cvv"
                      placeholder="123"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      maxLength={3}
                      type="password"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* E-Wallet Selection */}
          {paymentMethod === "ewallet" && (
            <Card className="shadow-card">
              <CardHeader>
                <h4 className="text-lg font-heading font-semibold">Select E-Wallet</h4>
              </CardHeader>
              <CardContent className="space-y-3">
                {ewallets.map((wallet) => (
                  <button
                    key={wallet.id}
                    onClick={() => setSelectedEwallet(wallet.id)}
                    className={`w-full flex items-center p-4 rounded-lg border-2 transition-all ${
                      selectedEwallet === wallet.id
                        ? "border-primary bg-card"
                        : "border-border bg-card hover:border-primary/50"
                    }`}
                  >
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center mr-4"
                      style={{ backgroundColor: wallet.color }}
                    >
                      <Smartphone className="w-5 h-5 text-white" />
                    </div>
                    <span className="font-medium flex-1 text-left text-foreground">{wallet.name}</span>
                    {selectedEwallet === wallet.id && (
                      <div className="w-4 h-4 rounded-full bg-nature" />
                    )}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Amount Summary */}
          <Card className="shadow-card border-primary/30 bg-card">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>RM {totalAmount}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Service Fee</span>
                  <span>RM 0</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between items-center">
                  <div>
                    <h4 className="text-lg font-heading font-semibold text-foreground">Total</h4>
                    <p className="text-xs text-muted-foreground">All inclusive</p>
                  </div>
                  <div className="text-3xl font-heading font-bold text-nature">RM {totalAmount}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button 
            onClick={handlePayment}
            className="w-full h-14 text-lg"
            size="lg"
          >
            Pay Now
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Payment;
