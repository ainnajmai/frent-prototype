import { useState } from "react";
import { PageBanner } from "@/components/PageBanner";
import { LogoButton } from "@/components/LogoButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send } from "lucide-react";
import guideProfile from "@/assets/guide-profile.jpg";

interface Message {
  id: number;
  sender: "user" | "guide";
  text: string;
  time: string;
}

const Messages = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      sender: "guide",
      text: "Hi! Thanks for booking with me. I'm excited to show you the hidden photography spots in Sabah! 📸",
      time: "10:30 AM"
    },
    {
      id: 2,
      sender: "user",
      text: "Hello! I'm really looking forward to it. What time should we meet?",
      time: "10:32 AM"
    },
    {
      id: 3,
      sender: "guide",
      text: "How about 5:00 PM tomorrow? Perfect timing for sunset at Tanjung Aru Beach! The golden hour there is absolutely stunning.",
      time: "10:35 AM"
    }
  ]);
  const [newMessage, setNewMessage] = useState("");

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;

    const message: Message = {
      id: messages.length + 1,
      sender: "user",
      text: newMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages([...messages, message]);
    setNewMessage("");

    setTimeout(() => {
      const guideResponse: Message = {
        id: messages.length + 2,
        sender: "guide",
        text: "Got it! I'll make sure everything is ready for our session. 👍",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, guideResponse]);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showBack>Messages</PageBanner>
      
      <div className="container mx-auto px-6 py-6 flex-1 flex flex-col max-w-4xl">
        {/* Logo Button */}
        <div className="flex justify-start mb-4">
          <LogoButton />
        </div>

        {/* Guide Info */}
        <Card className="shadow-card mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Avatar className="w-12 h-12">
                <AvatarImage src={guideProfile} alt="Marcus Tan" />
                <AvatarFallback>MT</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-heading font-semibold">Marcus Tan</h3>
                <p className="text-sm text-muted-foreground">Pro Photographer • Active now</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Messages */}
        <Card className="shadow-card flex-1 mb-4 flex flex-col">
          <CardContent className="p-6 flex-1 overflow-y-auto space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    message.sender === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p
                    className={`text-xs mt-1 ${
                      message.sender === "user"
                        ? "text-primary-foreground/70"
                        : "text-muted-foreground"
                    }`}
                  >
                    {message.time}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Message Input */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                size="icon"
                className="h-10 w-10"
                disabled={!newMessage.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Messages;
