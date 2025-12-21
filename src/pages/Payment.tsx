import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageBanner } from "@/components/PageBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Wallet, Smartphone, Shield, Clock, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCreatePaymentIntent, usePaymentIntent } from "@/hooks/usePayments";
import { useCreateBooking } from "@/hooks/useBookings";

const Payment = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }
  
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [selectedEwallet, setSelectedEwallet] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const createPaymentIntent = useCreatePaymentIntent();
  const createBooking = useCreateBooking();

  // Get booking data from localStorage
  const bookingData = JSON.parse(localStorage.getItem("pendingBooking") || "{}");
  const totalAmount = bookingData.total_price || localStorage.getItem("bookingAmount") || "150";

  const ewallets = [
    { id: "tng", name: "Touch 'n Go eWallet", color: "#015ABF" },
    { id: "grabpay", name: "GrabPay", color: "#00B14F" },
    { id: "boost", name: "Boost", color: "#EE2E24" },
  ];

  const handlePayment = async () => {
    if (paymentMethod === "card") {
      if (!cardNumber || !cardName || !expiryDate || !cvv) {
        toast.error("Please fill in all card details");
        return;
      }
    } else if (paymentMethod === "ewallet" && !selectedEwallet) {
      toast.error("Please select an e-wallet");
      return;
    }

    if (!user || !bookingData.buddy_id) {
      toast.error("Missing booking information. Please try again.");
      navigate("/");
      return;
    }

    setIsProcessing(true);

    try {
      // Create the booking first
      const booking = await createBooking.mutateAsync({
        buddy_id: bookingData.buddy_id,
        experience_id: bookingData.experience_id,
        booking_date: bookingData.booking_date,
        start_time: bookingData.start_time,
        end_time: bookingData.end_time,
        total_price: parseFloat(totalAmount),
        selected_addons: bookingData.selected_addons || [],
        pax_count: bookingData.pax_count || 1,
        addon_quantities: bookingData.addon_quantities || {},
        notes: null,
      });

      // Create payment intent (authorization only - not charged yet)
      await createPaymentIntent.mutateAsync({
        booking_id: booking.id,
        amount: parseFloat(totalAmount),
        payment_method: paymentMethod === "card" ? "card" : `ewallet_${selectedEwallet}`,
        payment_details: paymentMethod === "card" 
          ? { last4: cardNumber.slice(-4), card_name: cardName }
          : { ewallet_provider: selectedEwallet },
      });

      // Clear pending booking data
      localStorage.removeItem("pendingBooking");
      localStorage.removeItem("bookingAmount");

      toast.success("Booking request submitted! You'll be charged when the guide accepts.");
      setTimeout(() => navigate("/my-booking"), 1000);
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Failed to process booking. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-10">
      <PageBanner showBack>Payment</PageBanner>
      
      <div className="container mx-auto px-6 py-10">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Escrow Info Banner */}
          <Card className="border-adventure/30 bg-adventure/5">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-adventure mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium text-foreground mb-1">Secure Escrow Payment</p>
                  <p className="text-muted-foreground">
                    Your payment will only be charged when the guide accepts your booking. 
                    The funds are held securely until your experience is completed.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Payment Method</h4>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Not charged until guide accepts
              </p>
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

          {/* Payment Method Summary */}
          <Card className="shadow-card">
            <CardHeader>
              <h4 className="text-lg font-heading font-semibold">Selected Payment</h4>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                {paymentMethod === "card" ? (
                  <>
                    <div className="p-2 rounded-lg bg-primary text-primary-foreground">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Credit/Debit Card</p>
                      {cardNumber && (
                        <p className="text-sm text-muted-foreground">
                          **** **** **** {cardNumber.slice(-4) || "****"}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: ewallets.find(w => w.id === selectedEwallet)?.color || "#888" }}
                    >
                      <Smartphone className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">E-Wallet</p>
                      <p className="text-sm text-muted-foreground">
                        {ewallets.find(w => w.id === selectedEwallet)?.name || "Select an e-wallet"}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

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

          {/* Payment Flow Info */}
          <Card className="bg-muted/50 border-muted">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="text-sm text-muted-foreground space-y-1">
                  <p><strong>How it works:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-1">
                    <li>Your card/e-wallet is authorized (not charged)</li>
                    <li>Guide reviews and accepts your booking</li>
                    <li>Payment is charged and held in escrow</li>
                    <li>After your experience, funds are released to guide</li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button 
            onClick={handlePayment}
            className="w-full h-14 text-lg"
            size="lg"
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              "Authorize Payment"
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            By authorizing, you agree to our payment terms. Full refund if guide declines.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Payment;
