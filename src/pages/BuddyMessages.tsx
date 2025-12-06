import { useState } from "react";
import { PageBanner } from "@/components/PageBanner";
import { BuddyNavbar } from "@/components/BuddyNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Calendar, Clock, MapPin } from "lucide-react";

interface Conversation {
  id: string;
  customerName: string;
  customerAvatar: string;
  lastMessage: string;
  timestamp: string;
  unread: boolean;
  booking: {
    experience: string;
    date: string;
    time: string;
    options: string[];
    totalPrice: number;
  };
}

interface Message {
  id: string;
  sender: "buddy" | "customer";
  content: string;
  timestamp: string;
}

const mockConversations: Conversation[] = [
  {
    id: "1",
    customerName: "John Smith",
    customerAvatar: "",
    lastMessage: "Looking forward to the tour!",
    timestamp: "2 min ago",
    unread: true,
    booking: {
      experience: "Hidden Photography Spots",
      date: "Dec 15, 2025",
      time: "9:00 AM",
      options: ["Full Day", "Traditional Clothes Rental"],
      totalPrice: 400,
    },
  },
  {
    id: "2",
    customerName: "Sarah Johnson",
    customerAvatar: "",
    lastMessage: "Can we start earlier?",
    timestamp: "1 hour ago",
    unread: false,
    booking: {
      experience: "Local Food Tour",
      date: "Dec 16, 2025",
      time: "11:00 AM",
      options: ["Lunch", "Seafood"],
      totalPrice: 150,
    },
  },
  {
    id: "3",
    customerName: "Michael Lee",
    customerAvatar: "",
    lastMessage: "Thank you for the info!",
    timestamp: "Yesterday",
    unread: false,
    booking: {
      experience: "Island Hopping Adventure",
      date: "Dec 18, 2025",
      time: "7:00 AM",
      options: ["Speedboat", "Snorkeling"],
      totalPrice: 320,
    },
  },
];

const mockMessages: Message[] = [
  { id: "1", sender: "customer", content: "Hi Maya! I'm excited about our photography tour.", timestamp: "10:30 AM" },
  { id: "2", sender: "buddy", content: "Hello John! I'm excited too. We'll have an amazing time capturing Sabah's beauty!", timestamp: "10:32 AM" },
  { id: "3", sender: "customer", content: "What should I bring for the tour?", timestamp: "10:35 AM" },
  { id: "4", sender: "buddy", content: "Comfortable walking shoes, sunscreen, and your camera of course! I'll bring extra batteries and memory cards just in case.", timestamp: "10:38 AM" },
  { id: "5", sender: "customer", content: "Looking forward to the tour!", timestamp: "10:40 AM" },
];

export default function BuddyMessages() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(mockConversations[0]);
  const [messages] = useState<Message[]>(mockMessages);
  const [newMessage, setNewMessage] = useState("");

  const handleSend = () => {
    if (newMessage.trim()) {
      setNewMessage("");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PageBanner showLogo={false}>Messages</PageBanner>
      <BuddyNavbar />
      
      <div className="container mx-auto px-6 py-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-280px)]">
          {/* Conversation List */}
          <Card className="shadow-card lg:col-span-1">
            <CardContent className="p-0">
              <div className="p-4 border-b border-border">
                <h3 className="font-semibold text-foreground">Conversations</h3>
              </div>
              <ScrollArea className="h-[calc(100vh-360px)]">
                {mockConversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`p-4 border-b border-border cursor-pointer hover:bg-accent/50 transition-colors ${
                      selectedConversation?.id === conv.id ? "bg-accent" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={conv.customerAvatar} />
                          <AvatarFallback className="bg-secondary">
                            {conv.customerName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        {conv.unread && (
                          <span className="absolute top-0 right-0 w-3 h-3 bg-primary rounded-full" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-foreground truncate">{conv.customerName}</p>
                          <span className="text-xs text-muted-foreground">{conv.timestamp}</span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Chat Area */}
          <Card className="shadow-card lg:col-span-2 flex flex-col">
            {selectedConversation ? (
              <>
                {/* Chat Header with Booking Details */}
                <div className="p-4 border-b border-border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={selectedConversation.customerAvatar} />
                        <AvatarFallback className="bg-secondary">
                          {selectedConversation.customerName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">{selectedConversation.customerName}</p>
                        <Badge variant="secondary" className="text-xs">
                          {selectedConversation.booking.experience}
                        </Badge>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-primary">
                      RM {selectedConversation.booking.totalPrice}
                    </span>
                  </div>
                  
                  {/* Booking Info */}
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground bg-accent/30 rounded-lg p-3">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      <span>{selectedConversation.booking.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      <span>{selectedConversation.booking.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>{selectedConversation.booking.options.join(", ")}</span>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender === "buddy" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                            msg.sender === "buddy"
                              ? "bg-primary text-primary-foreground"
                              : "bg-accent text-accent-foreground"
                          }`}
                        >
                          <p className="text-sm">{msg.content}</p>
                          <p className={`text-xs mt-1 ${
                            msg.sender === "buddy" ? "text-primary-foreground/70" : "text-muted-foreground"
                          }`}>
                            {msg.timestamp}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {/* Message Input */}
                <div className="p-4 border-t border-border">
                  <div className="flex gap-3">
                    <Input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSend()}
                      className="flex-1"
                    />
                    <Button onClick={handleSend} size="icon">
                      <Send className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <CardContent className="flex-1 flex items-center justify-center">
                <p className="text-muted-foreground">Select a conversation to start messaging</p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
